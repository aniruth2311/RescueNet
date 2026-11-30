from app.models import ReflectedBase

print("\n========== RESCUENET ORM VERIFICATION ==========")

print("Total mapped tables:", len(ReflectedBase.classes))

print("\nMapped database tables:")

for table_name in ReflectedBase.classes.keys():
    print("-", table_name)

print("\nORM model loading successful!")