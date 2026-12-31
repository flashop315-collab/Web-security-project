"use client";

import { useEffect, useRef } from "react";

export default function ScoreGauge({ score = 0, grade = "F" }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let chart;
    let active = true;

    async function render() {
      const ApexCharts = (await import("apexcharts")).default;
      if (!active || !containerRef.current) return;

      const color =
        score >= 80 ? "#10B981" : score >= 55 ? "#F59E0B" : "#EF4444";

      const options = {
        chart: {
          type: "radialBar",
          height: 260,
          background: "transparent",
          fontFamily: "inherit",
        },
        series: [score],
        colors: [color],
        plotOptions: {
          radialBar: {
            hollow: { size: "62%" },
            track: { background: "#1F2937" },
            dataLabels: {
              name: {
                show: true,
                color: "#9CA3AF",
                fontSize: "13px",
                offsetY: -8,
              },
              value: {
                show: true,
                color: "#F9FAFB",
                fontSize: "34px",
                fontWeight: 700,
                offsetY: 4,
                formatter: (val) => `${val}`,
              },
            },
          },
        },
        labels: [`Grade ${grade}`],
        stroke: { lineCap: "round" },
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
  }, [score, grade]);

  return <div ref={containerRef} className="w-full" />;
}
