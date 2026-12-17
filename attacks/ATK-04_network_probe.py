import socket
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
s.settimeout(2)
s.connect(("1.1.1.1", 53))
print("NETWORK_REACHABLE")
