import math
import unittest
from review_camera import GROUND
from review_two_streets import layout as old_layout, street_point, flat, F, L
from review_lakeside import layout, PATH_WIDTH, PATH_CENTER, TREE_ROWS, clear_quad

class TestLakeside(unittest.TestCase):
    def test_compact_route_and_height(self):
        keys,walk,*_=layout()
        self.assertEqual(sorted(set(k['at'] for k in keys)),[k['at'] for k in keys])
        distance=lambda ks:sum(math.dist(flat(a['position']),flat(b['position'])) for a,b in zip(ks,ks[1:]))
        self.assertLess(distance(keys[3:]),.6*distance(old_layout()[0][4:]))
        for k in keys[3:-1]:self.assertAlmostEqual(k['position'][1],GROUND+.65)
        self.assertGreater(keys[-1]['position'][1],keys[-2]['position'][1])
        self.assertAlmostEqual(math.dist(*walk),6)
        self.assertEqual(flat(keys[-2]['target']),flat(walk[-1]))
    def test_three_rows_path_and_lake(self):
        _,walk,trees,people,cars,path,verges,water,strips=layout()
        self.assertEqual(len(trees),15)
        self.assertAlmostEqual(math.dist(path[1],path[2]),PATH_WIDTH)
        self.assertAlmostEqual(math.dist(walk[0],street_point('sakura',30,PATH_CENTER)),0)
        self.assertLess(TREE_ROWS[1],PATH_CENTER-PATH_WIDTH/2)
        self.assertGreater(TREE_ROWS[2],PATH_CENTER+PATH_WIDTH/2)
        self.assertEqual(len(verges),2)
        self.assertEqual(flat(water[0]),flat(street_point('sakura',24,26)))
    def test_populated_roads_and_no_footpath_parking(self):
        _,_,_,people,cars,*_=layout()
        for name in ('urban','sakura'):
            self.assertEqual(sum(p['street']==name for p in people),4)
            self.assertEqual(sum(c['street']==name for c in cars),3)
        origin=street_point('sakura',0,0)
        for c in cars:
            if c['street']=='sakura':
                offset=sum((c['position'][i]-origin[i])*d for i,d in zip((0,2),F))
                self.assertLess(offset+1,PATH_CENTER-PATH_WIDTH/2)
    def test_overlay_intersection_guard(self):
        quad=[[0,0,0],[2,0,0],[2,0,2],[0,0,2]]
        self.assertFalse(clear_quad(quad,[[(.5,.5),(1,.5),(1,1),(.5,1)]]))
        self.assertFalse(clear_quad(quad,[[(-1,-1),(3,-1),(3,3),(-1,3)]]))
        self.assertTrue(clear_quad(quad,[[(3,3),(4,3),(4,4),(3,4)]]))
