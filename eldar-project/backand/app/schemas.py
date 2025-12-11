from pydantic import BaseModel, EmailStr
from typing import List, Optional, Any
from datetime import datetime

class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    full_name: str
    role: str

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    created_at: datetime
    
    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User

class QuestionCreate(BaseModel):
    question_text: str
    question_type: str
    options: List[str]
    correct_answer: Any
    points: int = 1
    order: int

class Question(BaseModel):
    id: int
    test_id: int
    question_text: str
    question_type: str
    options: List[str]
    points: int
    order: int
    
    class Config:
        from_attributes = True

class QuestionWithAnswer(Question):
    correct_answer: Any

class TestCreate(BaseModel):
    title: str
    description: str
    subject: str
    duration: int
    questions: List[QuestionCreate]

class TestUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    subject: Optional[str] = None
    duration: Optional[int] = None
    is_active: Optional[bool] = None

class Test(BaseModel):
    id: int
    title: str
    description: str
    subject: str
    duration: int
    creator_id: int
    created_at: datetime
    is_active: bool
    questions: List[Question]
    
    class Config:
        from_attributes = True

class TestWithAnswers(Test):
    questions: List[QuestionWithAnswer]

class AnswerSubmit(BaseModel):
    question_id: int
    answer: Any

class ResultSubmit(BaseModel):
    test_id: int
    answers: List[AnswerSubmit]

class Result(BaseModel):
    id: int
    test_id: int
    student_id: int
    score: float
    max_score: int
    percentage: float
    started_at: datetime
    completed_at: Optional[datetime]
    
    class Config:
        from_attributes = True

class ResultDetail(Result):
    test: Test
    answers: List[dict]