import math
import unittest
from review_environment import street_layout
from review_camera import camera_keys, GROUND

class TestEnvironmentReview(unittest.TestCase):
    def test_preserve_approved_aerial_and_portrait(self):
        keys, walk, _, _, _ = street_layout()
        previous, previous_walk = camera_keys()
        self.assertEqual(keys[:3], previous[:3])
        self.assertEqual(keys[-1], previous[-1])
        self.assertEqual(walk, previous_walk)
        self.assertEqual([k['at'] for k in keys], sorted({k['at'] for k in keys}))
        self.assertAlmostEqual(math.dist(*walk), 8)

    def test_road_before_turn(self):
        keys, _, _, _, p = street_layout()
        self.assertEqual(keys[4]['position'], p(22, 0, 1.6))
        self.assertEqual(keys[5]['position'], p(12, 0, 1.6))
        self.assertAlmostEqual(math.dist(keys[4]['position'],keys[5]['position']),10)
        self.assertEqual(keys[6]['position'],p(4,9,.65))
        self.assertTrue(all(math.dist(k['position'],k['target'])>1 for k in keys))

    def test_provisional_ambient_placement(self):
        _, walk, trees, people, _ = street_layout()
        self.assertEqual(len(trees),4)
        self.assertEqual(len(people),5)
        for q in trees+[q for person in people for q in (person['start'],person['end'])]:
            self.assertEqual(q[1],GROUND)
            self.assertTrue(all(map(math.isfinite,q)))
        self.assertTrue(all(math.dist(person['start'],person['end'])>0 for person in people))
        self.assertTrue(any(math.dist(tree,walk[-1])<4 for tree in trees))

if __name__=='__main__': unittest.main()
