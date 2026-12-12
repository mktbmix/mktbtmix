import urllib.request
u = 'https://raw.githubusercontent.com/mktbmix/mktbtmix/0f2caba/'
open('print.html', 'wb').write(urllib.request.urlopen(u + 'print.html').read())
open('tools/ovfix.py', 'wb').write(urllib.request.urlopen(u + 'tools/ovfix.py').read())
