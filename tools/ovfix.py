import subprocess
open('print.html','wb').write(subprocess.check_output(['git','show','0f2caba:print.html']))
open('tools/ovfix.py','wb').write(subprocess.check_output(['git','show','0f2caba:tools/ovfix.py']))
