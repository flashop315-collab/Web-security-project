"use client";

import { useEffect, useRef } from "react";

export default function ChecksDonut({ pass = 0, warn = 0, fail = 0 }) {
  const containerRef = useRef(null);

  useEffect(() => {
    let chart;
    let active = true;

    async function render() {
      const ApexCharts = (await import("apexcharts")).default;
      if (!active || !containerRef.current) return;

      const total = pass + warn + fail;
      const options = {
        chart: {
          type: "donut",
          height: 260,
          background: "transparent",
          fontFamily: "inherit",
        },
        series: total > 0 ? [pass, warn, fail] : [1],
        labels: total > 0 ? ["Passed", "Warning", "Failed"] : ["No Checks"],
        colors: total > 0 ? ["#10B981", "#F59E0B", "#EF4444"] : ["#1F2937"],
        legend: {
          position: "bottom",
          labels: { colors: "#9CA3AF" },
        },
        dataLabels: { enabled: total > 0 },
        stroke: { colors: ["#111827"], width: 2 },
        plotOptions: {
          pie: {
            donut: {
              size: "66%",
              labels: {
                show: true,
                total: {
                  show: true,
                  label: "Checks",
                  color: "#9CA3AF",
                  formatter: () => `${total}`,
                },
                value: {
                  color: "#F9FAFB",
                  fontSize: "22px",
                  fontWeight: 700,
                },
              },
            },
          },
        },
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
  }, [pass, warn, fail]);

  return <div ref={containerRef} className="w-full" />;
}
