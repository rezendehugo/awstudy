from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Iterable


@dataclass(frozen=True)
class Estimate:
    segments: int
    characters: int
    estimated_input_tokens: int
    estimated_output_tokens: int
    estimated_requests: int
    estimated_input_cost_usd: float
    estimated_output_cost_usd: float
    estimated_total_cost_usd: float

    def as_dict(self) -> dict[str, int | float]:
        return asdict(self)


def estimate(
    texts: Iterable[str],
    *,
    batch_size: int = 16,
    output_ratio: float = 1.15,
    input_price_per_million: float = 0.25,
    output_price_per_million: float = 2.0,
    price_multiplier: float = 1.0,
) -> Estimate:
    values = list(texts)
    characters = sum(len(text) for text in values)
    input_tokens = max(1, round(characters / 4))
    output_tokens = max(1, round(input_tokens * output_ratio))
    requests = (len(values) + batch_size - 1) // batch_size
    input_cost = input_tokens / 1_000_000 * input_price_per_million * price_multiplier
    output_cost = output_tokens / 1_000_000 * output_price_per_million * price_multiplier
    return Estimate(
        len(values), characters, input_tokens, output_tokens, requests,
        round(input_cost, 6), round(output_cost, 6), round(input_cost + output_cost, 6),
    )
