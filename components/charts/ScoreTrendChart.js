"use client";

import { useEffect, useRef } from "react";

export default function ScoreTrendChart({ items = [] }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let chart;
    let active = true;

    async function render() {
      const ApexCharts = (await import("apexcharts")).default;
      if (!active || !containerRef.current) return;

      const options = {
        chart: {
          type: "area",
          height: 260,
          background: "transparent",
          toolbar: { show: false },
          fontFamily: "inherit",
        },
        series: [
          {
            name: "Safety Score",
            data: items.map((item) => item.overall_score),
          },
        ],
        xaxis: {
          categories: items.map((item) => item.domain),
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
        colors: ["#06B6D4"],
        stroke: { curve: "smooth", width: 2.5 },
        fill: {
          type: "gradient",
          gradient: {
            shadeIntensity: 1,
            opacityFrom: 0.35,
            opacityTo: 0.02,
          },
        },
        dataLabels: { enabled: false },
        markers: { size: 4, colors: ["#22D3EE"], strokeColors: "#090D16" },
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
  }, [items]);

  return <div ref={containerRef} className="w-full" />;
}
