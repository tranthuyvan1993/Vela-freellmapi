import unittest

from prime import is_prime


class PrimeTests(unittest.TestCase):
    def test_numbers_below_two_are_not_prime(self):
        for number in (-7, 0, 1):
            with self.subTest(number=number):
                self.assertFalse(is_prime(number))

    def test_small_primes(self):
        for number in (2, 3, 5, 7, 97):
            with self.subTest(number=number):
                self.assertTrue(is_prime(number))

    def test_composites_and_perfect_squares(self):
        for number in (4, 6, 9, 25, 49, 100):
            with self.subTest(number=number):
                self.assertFalse(is_prime(number))


if __name__ == '__main__':
    unittest.main()
