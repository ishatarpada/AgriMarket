import pymysql

# Django 6.x checks MySQLdb.version_info >= (2, 2, 1); configure PyMySQL shim cleanly.
pymysql.version_info = (2, 2, 7, "final", 0)
pymysql.__version__ = "2.2.7"
pymysql.install_as_MySQLdb()
