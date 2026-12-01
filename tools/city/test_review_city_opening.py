import unittest
from pathlib import Path
from review_city_opening import extend, adapt_template, START, GLIDE, OPENING_POSITION
from review_lakeside import layout


class TestCityOpening(unittest.TestCase):
    def test_preserves_all_approved_keys_and_scene(self):
        keys,walk,trees,people,cars,*_=layout()
        source=dict(keys=keys,labels=['shot']*len(keys),walk=walk,trees=trees,
                    people=people,cars=cars,vertices=[],walkStart=.45,walkEnd=.49)
        result,hits=extend(source)
        self.assertEqual(hits,0)
        self.assertEqual(result['keys'][2:],keys)
        self.assertEqual([k['at'] for k in result['keys'][:2]],[START,GLIDE])
        self.assertEqual(result['keys'][0]['position'],OPENING_POSITION)
        self.assertEqual(result['keys'][0]['position'],result['keys'][1]['position'])
        self.assertEqual(result['keys'][0]['target'],result['keys'][1]['target'])
        for key in ('walk','trees','people','cars','walkStart','walkEnd'):
            self.assertEqual(result[key],source[key])
        self.assertEqual(len(source['keys']),14)

    def test_rejects_intersecting_glide(self):
        keys,*_=layout()
        # Large triangle through the segment midpoint, perpendicular to the X direction.
        x=(OPENING_POSITION[0]+keys[0]['position'][0])/2
        source=dict(keys=keys,labels=['shot']*len(keys),
                    vertices=[x,-1000,-1000,x,1000,-1000,x,0,1000])
        with self.assertRaisesRegex(ValueError,'intersects'):
            extend(source)

    def test_template_is_local_and_preserves_timeline_end(self):
        template=Path(__file__).with_name('environment_review.html').read_text()
        result=adapt_template(template)
        self.assertIn('min="-150" max="580" value="-150"',result)
        self.assertIn('slider.value=slider.min',result)
        self.assertIn('t>=0?2.605089:',result)
        self.assertIn('gl.uniform1f(u.focalLength,focal(t))',result)
        self.assertIn('zoom=h*focal(t)/2',result)
        with self.assertRaises(ValueError):
            adapt_template(result)


if __name__=='__main__':
    unittest.main()
