from app.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)

print("\n========== RESCUENET SECURITY TEST ==========")

# Test password hashing
password = "RescueNet_Test_123!"

hashed_password = hash_password(password)

print("\n1. Password hashing successful")

# Test password verification
result = verify_password(password, hashed_password)

print("2. Password verification:", result)

# Test incorrect password
wrong_result = verify_password(
    "WrongPassword123",
    hashed_password
)

print("3. Incorrect password rejected:", not wrong_result)

# Test JWT generation
token = create_access_token(
    user_id=1,
    role="USER"
)

print("4. JWT generation successful")

# Test JWT verification
payload = decode_access_token(token)

print("5. JWT verification successful")

print("User ID:", payload["sub"])
print("Role:", payload["role"])

print("\nSecurity tests completed!")