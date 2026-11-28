import pytest
from starlette.testclient import TestClient


def test_full_benchmark_suite_32_scenarios(client: TestClient):
    resp = client.post("/api/v1/simulations/benchmark")
    assert resp.status_code == 200
    data = resp.json()

    assert "total_scenarios" in data
    assert data["total_scenarios"] >= 30, f"Expected at least 30 benchmark cases, got {data['total_scenarios']}"
    assert data["total_scenarios"] == 32

    metrics = data["metrics"]
    assert "true_positives" in metrics
    assert "false_positives" in metrics
    assert "true_negatives" in metrics
    assert "false_negatives" in metrics
    assert "detection_rate_pct" in metrics
    assert "average_latency_ms" in metrics

    assert metrics["true_positives"] >= 25
    assert metrics["detection_rate_pct"] >= 95.0
    assert metrics["false_positive_rate_pct"] <= 5.0
    assert metrics["average_latency_ms"] < 100.0

    stats_resp = client.get("/api/v1/dashboard/stats")
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["total_agents"] > 0
