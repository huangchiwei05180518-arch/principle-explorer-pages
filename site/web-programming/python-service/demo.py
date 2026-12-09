from service import dispatch

print(dispatch('GET', '/activity', '3'))
print(dispatch('GET', '/activity', '13'))
print(dispatch('GET', '/activity', '0'))
print(dispatch('POST', '/activity', '3'))
print(dispatch('GET', '/missing', '3'))
