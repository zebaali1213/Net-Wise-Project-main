import string
from pathlib import Path


def check_password_strength(password: str):
    score = 0
    classes_found = 0

    if any(ch.isupper() for ch in password):
        score += 1
        classes_found += 1
    if any(ch.islower() for ch in password):
        score += 1
        classes_found += 1
    if any(ch.isdigit() for ch in password):
        score += 1
        classes_found += 1
    if any(ch in string.punctuation for ch in password):
        score += 1
        classes_found += 1

    if classes_found < 4:
        return score, classes_found

    if len(password) >= 8:
        score += 1
    if len(password) >= 12:
        score += 1
    if len(password) >= 16:
        score += 1
    if len(password) >= 20:
        score += 1

    return score, classes_found


def load_common_passwords(filename="common.txt"):
    path = Path(filename)

    if not path.exists():
        print("Warning: common.txt not found. Skipping common password check.")
        return set()

    try:
        with open(path, "r", encoding="utf-8") as f:
            return set(line.strip() for line in f if line.strip())
    except Exception as e:
        print("Error reading common.txt:", e)
        return set()


def check_password(password, common_passwords):
    if not password:
        print("Error: Password cannot be empty.")
        return

    if password in common_passwords:
        print("Password is too common. Your password strength is 0.")
        return

    score, classes_found = check_password_strength(password)

    if score == 0:
        print("Password is too weak.")
    elif score == 1:
        print("Password is weak.")
    elif score == 2:
        print("Password is average.")
    elif score in (3, 4):
        print("Password is not that strong.")
    else:
        print("Password is extremely strong.")

    if classes_found < 4:
        print("Password must contain:")
        print("- at least one uppercase letter")
        print("- at least one lowercase letter")
        print("- at least one digit")
        print("- at least one special character")


def main():
    common_passwords = load_common_passwords()

    try:
        while True:
            password = input("Enter password: ")
            check_password(password, common_passwords)
            print()

    except KeyboardInterrupt:
        print("\nProgram stopped.")


if __name__ == "__main__":
    main()