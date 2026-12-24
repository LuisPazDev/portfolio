import unittest,tempfile,sys,subprocess,sqlite3
from pathlib import Path
class TestDestination(unittest.TestCase):
    def test_restart(self):
        with tempfile.TemporaryDirectory() as d:
            p=str(Path(d)/'model.db')
            def start(*args):
                return subprocess.Popen([sys.executable,'-B',str(Path(__file__).with_name('sync.py')),p,*args],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
            self.assertIn('Acknowledgement lost',start('A','9800','--lose').communicate()[1])
            for key,expected in [('A',['replayed','replayed']),('B',['created','replayed'])]:
                workers=[start(key,'9800') for _ in range(2)]
                self.assertEqual(sorted(j.communicate()[0].strip() for j in workers),expected)
            self.assertEqual(start('A','9900').communicate()[0].strip(),'conflict')
            db=sqlite3.connect(p)
            self.assertEqual(db.execute('select * from orders order by id').fetchall(),[('A',9800),('B',9800)])
            self.assertEqual(db.execute('select count(*) from attempts').fetchone()[0],6)
            db.close()
if __name__=='__main__': unittest.main()

