import os
print("CWD:", os.getcwd())
print("PARENT_LIST:", os.listdir("..") if os.path.exists("..") else "NO_PARENT")
