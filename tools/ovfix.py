import urllib.request
u = 'https://raw.githubusercontent.com/mktbmix/mktbtmix/f49fd26/tools/ovfix.py'
open('tools/ovfix.py', 'wb').write(urllib.request.urlopen(u).read())
