'''import os

email = input("Enter your email: ").strip()

url = "https://haveibeenpwned.com/account/" + email

os.system("start " + url) '''
import os
import re

try:
    email = input("Enter your email: ").strip()

    # Check if empty
    if not email:
        print("Error: please enter an email.")
        exit()

    # Basic email validation
    pattern = r"^[\w\.-]+@[\w\.-]+\.\w+$"
    if not re.match(pattern, email):
        print("Error: Invalid email format, your email must be like " \
        "example@gmail.com.")
        exit()

    url = "https://haveibeenpwned.com/account/" + email

    print("Opening browser to check the email...")

    result = os.system("start " + url)

    if result != 0:
        print("Error: Could not open the browser.")

except KeyboardInterrupt:
    print("\nOperation cancelled by user.")

except Exception as e:
    print("Unexpected error:", e)