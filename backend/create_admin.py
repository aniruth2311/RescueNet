from getpass import getpass

from sqlalchemy.exc import IntegrityError

from app.database import SessionLocal
from app.models import Users
from app.security import hash_password


def create_admin():

    print("\n========== RESCUENET ADMIN SETUP ==========\n")

    name = input("Enter administrator name: ").strip()
    email = input("Enter administrator email: ").strip().lower()

    if len(name) < 2:
        print("Error: Name must contain at least 2 characters.")
        return

    if "@" not in email or "." not in email.split("@")[-1]:
        print("Error: Enter a valid email address.")
        return

    password = getpass("Enter administrator password: ")
    confirm_password = getpass("Confirm administrator password: ")

    if len(password) < 8 or len(password) > 128:
        print("Error: Password must contain 8 to 128 characters.")
        return

    if password != confirm_password:
        print("Error: Passwords do not match.")
        return

    db = SessionLocal()

    try:

        existing_admin = db.query(Users).filter(
            Users.email == email
        ).first()

        if existing_admin:
            print("An account with this email already exists.")
            return

        admin = Users(
            name=name,
            email=email,
            password_hash=hash_password(password),
            role="ADMIN",
            status="ACTIVE"
        )

        db.add(admin)
        db.commit()
        db.refresh(admin)

        print("\nAdministrator created successfully!")
        print("Admin ID:", admin.id)
        print("Name:", admin.name)
        print("Email:", admin.email)
        print("Role:", admin.role)
        print("Status:", admin.status)

    except IntegrityError:
        db.rollback()
        print("Unable to create administrator. Email may already exist.")

    except Exception as error:
        db.rollback()
        print("Administrator creation failed:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()