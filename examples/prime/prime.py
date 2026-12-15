"""Small exercise for trying Claude Code through FreeLLMAPI."""

from math import isqrt


def is_prime(number: int) -> bool:
    """Return whether an integer is prime."""
    if number < 2:
        return False
    for divisor in range(2, isqrt(number) + 1):
        if number % divisor == 0:
            return False
    return True


def next_prime(n: int) -> int:
    """Return the smallest prime greater than n."""
    candidate = n + 1
    while not is_prime(candidate):
        candidate += 1
    return candidate
