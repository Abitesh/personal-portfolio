import math
import unittest
from review_camera import camera_keys, clearance, segment_distance, contains, plan_to_local, WEST, NORTH

class TestCameraReview(unittest.TestCase):
    def test_crossing_and_collinear(self):
        self.assertEqual(segment_distance((0,0),(3,0),(1,-1),(1,1)),0)
        self.assertEqual(segment_distance((0,0),(3,0),(1,0),(4,0)),0)
        self.assertAlmostEqual(segment_distance((0,0),(3,0),(0,2),(3,2)),2)
    def test_polygon_clearance(self):
        ring=[(0,0),(4,0),(4,4),(0,4)]
        self.assertTrue(contains((2,2),ring))
        self.assertEqual(clearance((-1,2),(5,2),[ring]),0)
        self.assertEqual(clearance((2,2),(5,2),[ring]),0)
        self.assertAlmostEqual(clearance((-1,5),(5,5),[ring]),1)
    def test_camera_keys_and_metric_walk(self):
        keys,walk=camera_keys()
        self.assertEqual([k['at'] for k in keys],[0,.10,.23,.37,.47,.58])
        self.assertAlmostEqual(math.dist(*walk),8)
        self.assertEqual(plan_to_local((0,0),2),[WEST,2,NORTH])
        self.assertAlmostEqual(keys[-1]['position'][1]-walk[-1][1],1.68)
        self.assertTrue(all(math.dist(k['position'],k['target'])>1 for k in keys))

if __name__=='__main__': unittest.main()
