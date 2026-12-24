"""Local SQLite destination model, separate from the WooCommerce/Tryton fixture."""
import sqlite3,sys
def deliver(path,order,cents,lose=False):
    if not order or type(cents)!=int or cents<=0: raise ValueError("Invalid order")
    db=sqlite3.connect(path,timeout=5)
    try:
        with db:
            db.execute('create table if not exists orders(id text primary key, cents integer not null)')
            db.execute('create table if not exists attempts(id text,cents integer,result text)')
            created=db.execute('insert or ignore into orders values (?,?)',(order,cents)).rowcount
            stored=db.execute('select cents from orders where id=?',(order,)).fetchone()[0]
            result='conflict' if stored!=cents else ('created' if created else 'replayed')
            db.execute('insert into attempts values (?,?,?)',(order,cents,result))
        if lose: raise TimeoutError("Acknowledgement lost after commit")
        return result
    finally: db.close()
if __name__=='__main__':
    print(deliver(sys.argv[1],sys.argv[2],int(sys.argv[3]),'--lose' in sys.argv))

