from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from datetime import timedelta, datetime
from typing import List
from . import models, schemas, auth
from .database import engine, get_db

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Testing System API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Auth endpoints
@app.post("/api/register", response_model=schemas.Token)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(
        username=user.username,
        email=user.email,
        hashed_password=hashed_password,
        full_name=user.full_name,
        role=user.role
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    access_token = auth.create_access_token(
        data={"sub": db_user.username},
        expires_delta=timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": db_user
    }

@app.post("/api/login", response_model=schemas.Token)
def login(user_credentials: schemas.UserLogin, db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == user_credentials.username).first()
    
    if not user or not auth.verify_password(user_credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password"
        )
    
    access_token = auth.create_access_token(
        data={"sub": user.username},
        expires_delta=timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }

@app.get("/api/me", response_model=schemas.User)
def get_current_user(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

# Test endpoints
@app.post("/api/tests", response_model=schemas.Test)
def create_test(
    test: schemas.TestCreate,
    current_user: models.User = Depends(auth.get_current_teacher),
    db: Session = Depends(get_db)
):
    db_test = models.Test(
        title=test.title,
        description=test.description,
        subject=test.subject,
        duration=test.duration,
        creator_id=current_user.id
    )
    db.add(db_test)
    db.commit()
    db.refresh(db_test)
    
    for question_data in test.questions:
        db_question = models.Question(
            test_id=db_test.id,
            question_text=question_data.question_text,
            question_type=question_data.question_type,
            options=question_data.options,
            correct_answer=question_data.correct_answer,
            points=question_data.points,
            order=question_data.order
        )
        db.add(db_question)
    
    db.commit()
    db.refresh(db_test)
    return db_test

@app.get("/api/tests", response_model=List[schemas.Test])
def get_tests(
    skip: int = 0,
    limit: int = 100,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role == "teacher":
        tests = db.query(models.Test).filter(models.Test.creator_id == current_user.id).offset(skip).limit(limit).all()
    else:
        tests = db.query(models.Test).filter(models.Test.is_active == True).offset(skip).limit(limit).all()
    return tests

@app.get("/api/tests/{test_id}", response_model=schemas.Test)
def get_test(
    test_id: int,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    test = db.query(models.Test).filter(models.Test.id == test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    if not test.is_active and current_user.role != "teacher":
        raise HTTPException(status_code=403, detail="Test is not active")
    
    return test

@app.get("/api/tests/{test_id}/with-answers", response_model=schemas.TestWithAnswers)
def get_test_with_answers(
    test_id: int,
    current_user: models.User = Depends(auth.get_current_teacher),
    db: Session = Depends(get_db)
):
    test = db.query(models.Test).filter(models.Test.id == test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    if test.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return test

@app.put("/api/tests/{test_id}", response_model=schemas.Test)
def update_test(
    test_id: int,
    test_update: schemas.TestUpdate,
    current_user: models.User = Depends(auth.get_current_teacher),
    db: Session = Depends(get_db)
):
    db_test = db.query(models.Test).filter(models.Test.id == test_id).first()
    if not db_test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    if db_test.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    for key, value in test_update.dict(exclude_unset=True).items():
        setattr(db_test, key, value)
    
    db.commit()
    db.refresh(db_test)
    return db_test

@app.delete("/api/tests/{test_id}")
def delete_test(
    test_id: int,
    current_user: models.User = Depends(auth.get_current_teacher),
    db: Session = Depends(get_db)
):
    db_test = db.query(models.Test).filter(models.Test.id == test_id).first()
    if not db_test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    if db_test.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(db_test)
    db.commit()
    return {"message": "Test deleted successfully"}

# Result endpoints
@app.post("/api/results", response_model=schemas.Result)
def submit_result(
    result: schemas.ResultSubmit,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    test = db.query(models.Test).filter(models.Test.id == result.test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    score = 0
    max_score = 0
    answers_dict = []
    
    for answer in result.answers:
        question = db.query(models.Question).filter(models.Question.id == answer.question_id).first()
        if question:
            max_score += question.points
            is_correct = False
            
            if question.question_type == "single":
                is_correct = str(answer.answer) == str(question.correct_answer)
            elif question.question_type == "multiple":
                # answer.answer и correct_answer должны быть списками
                user_ans = answer.answer or []  
                correct_ans = question.correct_answer or []

                # переводим всё в строки, убираем None
                user_ans = [str(a) for a in user_ans if a is not None]
                correct_ans = [str(a) for a in correct_ans if a is not None]

                is_correct = sorted(user_ans) == sorted(correct_ans)

            elif question.question_type == "text":
                is_correct = answer.answer.strip().lower() == question.correct_answer.strip().lower()
            
            if is_correct:
                score += question.points
            
            answers_dict.append({
                "question_id": answer.question_id,
                "answer": answer.answer,
                "is_correct": is_correct
            })
    
    percentage = (score / max_score * 100) if max_score > 0 else 0
    
    db_result = models.Result(
        test_id=result.test_id,
        student_id=current_user.id,
        answers=answers_dict,
        score=score,
        max_score=max_score,
        percentage=percentage,
        completed_at=datetime.utcnow()
    )
    
    db.add(db_result)
    db.commit()
    db.refresh(db_result)
    
    return db_result

@app.get("/api/results/my", response_model=List[schemas.Result])
def get_my_results(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    results = db.query(models.Result).filter(models.Result.student_id == current_user.id).all()
    return results

@app.get("/api/results/test/{test_id}", response_model=List[schemas.Result])
def get_test_results(
    test_id: int,
    current_user: models.User = Depends(auth.get_current_teacher),
    db: Session = Depends(get_db)
):
    test = db.query(models.Test).filter(models.Test.id == test_id).first()
    if not test:
        raise HTTPException(status_code=404, detail="Test not found")
    
    if test.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    results = db.query(models.Result).filter(models.Result.test_id == test_id).all()
    return results

@app.get("/api/stats/teacher")
def get_teacher_stats(
    current_user: models.User = Depends(auth.get_current_teacher),
    db: Session = Depends(get_db)
):
    tests = db.query(models.Test).filter(models.Test.creator_id == current_user.id).all()
    total_tests = len(tests)
    
    total_attempts = 0
    for test in tests:
        total_attempts += len(test.results)
    
    return {
        "total_tests": total_tests,
        "total_attempts": total_attempts
    }