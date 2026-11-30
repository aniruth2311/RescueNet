import os
import secrets
import hashlib
from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, InvalidHashError
from jose import jwt

load_dotenv()

# ==========================================
# JWT CONFIGURATION
# ==========================================

SECRET_KEY = os.getenv("JWT_SECRET_KEY")

ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
)

if not SECRET_KEY:
    raise RuntimeError("JWT_SECRET_KEY is missing from .env")

# ==========================================
# ARGON2 PASSWORD HASHING
# ==========================================

password_hasher = PasswordHasher()


def hash_password(password: str) -> str:
    """
    Convert a plain password into an Argon2 hash.
    """

    return password_hasher.hash(password)


def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    """
    Verify a password against its stored Argon2 hash.
    """

    try:
        return password_hasher.verify(
            hashed_password,
            plain_password
        )

    except (VerifyMismatchError, InvalidHashError):
        return False


# ==========================================
# JWT ACCESS TOKEN GENERATION
# ==========================================

def create_access_token(
    user_id: int,
    role: str
) -> str:

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": expire,
        "iat": datetime.now(timezone.utc)
    }

    token = jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )

    return token


# ==========================================
# JWT ACCESS TOKEN VERIFICATION
# ==========================================

def decode_access_token(token: str):

    return jwt.decode(
        token,
        SECRET_KEY,
        algorithms=[ALGORITHM]
    )

# ==========================================
# REFRESH TOKEN CONFIGURATION
# ==========================================

REFRESH_TOKEN_EXPIRE_DAYS = 7


# ==========================================
# REFRESH TOKEN GENERATION
# ==========================================

def create_refresh_token() -> str:
    """
    Generate a cryptographically secure refresh token.
    """

    return secrets.token_urlsafe(64)


# ==========================================
# REFRESH TOKEN HASHING
# ==========================================

def hash_refresh_token(token: str) -> str:
    """
    Store only the SHA-256 hash in MySQL.
    """

    return hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()