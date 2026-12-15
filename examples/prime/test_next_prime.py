"""Tests for the next_prime function."""

import unittest

from prime import next_prime


class NextPrimeTests(unittest.TestCase):
    def test_next_prime_negative_three_returns_two(self):
        self.assertEqual(next_prime(-3), 2)

    def test_next_prime_two_returns_three(self):
        self.assertEqual(next_prime(2), 3)

    def test_next_prime_fourteen_returns_seventeen(self):
        self.assertEqual(next_prime(14), 17)

    def test_next_prime_forty_nine_returns_fifty_three(self):
        self.assertEqual(next_prime(49), 53)


if __name__ == '__main__':
    unittest.main()