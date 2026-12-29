import platform
from datetime import datetime


def hello(name):
    name = str(name).strip()[:40] or "বন্ধু"
    return f"স্বাগতম, {name}! এই বার্তা পাইথন ফাইল থেকে এসেছে।"


def add(a, b):
    try:
        total = float(a) + float(b)
    except ValueError:
        return "দুটি ঘরেই সংখ্যা লিখুন।"
    if not abs(total) < float("inf"):
        return "সংখ্যাটি অনেক বড়।"
    return f"যোগফল: {total:g}"


def info():
    now = datetime.now().strftime("%H:%M:%S")
    return f"Python {platform.python_version()} চলছে, সময় {now}"
