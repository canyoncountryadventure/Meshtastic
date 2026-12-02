import unittest
from transfer import canonical,normalize

class VerificationTests(unittest.TestCase):
    def test_json_numeric_spelling_and_object_order_are_equivalent(self):
        cols=[{'column_name':'metrics','data_type':'jsonb'}]
        self.assertEqual(canonical({'metrics':{'a':1.0,'b':[2.0,True,None]}},cols),canonical({'metrics':'{"b":[2,true,null],"a":1}'},cols))
    def test_numeric_strings_and_booleans_do_not_equal_numbers(self):
        col={'data_type':'jsonb'}
        self.assertNotEqual(normalize({'a':1},col),normalize({'a':'1'},col))
        self.assertNotEqual(normalize({'a':1},col),normalize({'a':True},col))
    def test_timestamp_microseconds_remain_significant(self):
        col={'data_type':'timestamp with time zone'}
        self.assertEqual(normalize('2026-12-01 12:00:00.123456+00',col),normalize('2026-12-01T12:00:00.123456Z',col))
        self.assertNotEqual(normalize('2026-12-01T12:00:00.123456Z',col),normalize('2026-12-01T12:00:00.123000Z',col))

if __name__=='__main__':unittest.main()
