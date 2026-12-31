"use client";

import { useEffect, useRef } from "react";

export default function DomainComparisonBar({ domains = [] }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let chart;
    let active = true;

    async function render() {
      const ApexCharts = (await import("apexcharts")).default;
      if (!active || !containerRef.current) return;

      const options = {
        chart: {
          type: "bar",
          height: 260,
          background: "transparent",
          toolbar: { show: false },
          fontFamily: "inherit",
        },
        series: [
          {
            name: "Latest Score",
            data: domains.map((d) => d.overall_score),
          },
        ],
        xaxis: {
          categories: domains.map((d) => d.domain),
          labels: {
            style: { colors: "#9CA3AF", fontSize: "11px" },
            rotate: -25,
          },
          axisBorder: { color: "#1F2937" },
          axisTicks: { color: "#1F2937" },
        },
        yaxis: {
          min: 0,
          max: 100,
          labels: { style: { colors: "#9CA3AF" } },
        },
        grid: { borderColor: "#1F2937", strokeDashArray: 4 },
        plotOptions: {
          bar: {
            borderRadius: 6,
            columnWidth: "48%",
            distributed: true,
          },
        },
        colors: domains.map((d) =>
          d.overall_score >= 80
            ? "#10B981"
            : d.overall_score >= 55
              ? "#F59E0B"
              : "#EF4444"
        ),
        legend: { show: false },
        dataLabels: { enabled: false },
        tooltip: { theme: "dark" },
        theme: { mode: "dark" },
      };

      chart = new ApexCharts(containerRef.current, options);
      await chart.render();
    }

    render();
    return () => {
      active = false;
      if (chart) chart.destroy();
    };
  }, [domains]);

  return <div ref={containerRef} className="w-full" />;
}
