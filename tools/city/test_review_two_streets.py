import math
import unittest
from review_two_streets import layout, street_point, segment_triangle, car_corners, F, L
from review_camera import camera_keys, GROUND

class TestTwoStreets(unittest.TestCase):
    def test_left_turn_and_shot_order(self):
        keys,walk,*_=layout()
        self.assertEqual(keys[:2],camera_keys()[0][:2])
        self.assertEqual([k['at'] for k in keys], sorted({k['at'] for k in keys}))
        self.assertAlmostEqual(F[0]*L[0]+F[1]*L[1],0)
        self.assertLess(F[0]*L[1]-F[1]*L[0],0) # north-up plan z south, left turn
        self.assertEqual(keys[4]['position'],street_point('urban',-100,8,.65))
        self.assertEqual(keys[7]['position'],street_point('sakura',18,3,.65))
        for k in keys[4:12]:self.assertAlmostEqual(k['position'][1],GROUND+.65)
        self.assertAlmostEqual(math.dist(*walk),8)
        self.assertEqual(keys[9]['target'][::2],walk[-1][::2])
        self.assertEqual(keys[11]['target'][::2],walk[-1][::2])
        self.assertAlmostEqual(keys[11]['position'][0]-walk[-1][0],2.5*L[0])
        self.assertGreater(keys[-1]['position'][1],keys[-2]['position'][1])
    def test_both_streets_populated_and_two_tree_rows(self):
        _,_,trees,people,cars=layout()
        self.assertEqual(len(trees),12)
        for offset in (-9,21):self.assertEqual(sum(street_point('sakura',s,offset) in trees for s in (26,36,46,56,66,76)),6)
        for street in ('urban','sakura'):
            self.assertEqual(sum(p['street']==street for p in people),4)
            self.assertEqual(sum(c['street']==street for c in cars),3)
        for c in cars:self.assertEqual(len(car_corners(c)),4)
    def test_triangle_segment_hit_and_miss(self):
        tri=((0,0,0),(1,0,0),(0,1,0))
        self.assertTrue(segment_triangle((.2,.2,-1),(.2,.2,1),*tri))
        self.assertFalse(segment_triangle((2,2,-1),(2,2,1),*tri))
        self.assertFalse(segment_triangle((.2,.2,-2),(.2,.2,-1),*tri))

if __name__=='__main__':unittest.main()
