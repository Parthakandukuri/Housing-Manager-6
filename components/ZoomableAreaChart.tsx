
import React, { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import { formatINR } from '../utils';

interface DataPoint {
  date: string;
  amount: number;
}

interface ChartSeries {
  name: string;
  color: string;
  data: DataPoint[];
}

interface ZoomableAreaChartProps {
  series: ChartSeries[];
}

export const ZoomableAreaChart: React.FC<ZoomableAreaChartProps> = ({ series }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || series.length === 0) return;

    // Clear previous
    const svg = (d3 as any).select(svgRef.current);
    svg.selectAll("*").remove();

    const containerWidth = containerRef.current.clientWidth;
    const margin = { top: 20, right: 30, bottom: 30, left: 60 }; // Adjusted for cleaner look
    const width = containerWidth - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;

    // Parse Dates
    const parseDate = (d3 as any).timeParse("%Y-%m-%d");
    
    // Flatten data to find global extents
    const allDataPoints = series.flatMap(s => s.data.map(d => ({
        ...d,
        parsedDate: parseDate(d.date) as Date
    })));

    if (allDataPoints.length === 0) return;

    const xExtent = (d3 as any).extent(allDataPoints, (d: any) => d.parsedDate) as [Date, Date];
    // If only one date, extend slightly to show point
    if (xExtent[0].getTime() === xExtent[1].getTime()) {
        xExtent[0] = (d3 as any).timeDay.offset(xExtent[0], -1);
        xExtent[1] = (d3 as any).timeDay.offset(xExtent[1], 1);
    }

    const yMax = (d3 as any).max(allDataPoints, (d: any) => d.amount) || 0;

    // Scales
    const x = (d3 as any).scaleTime()
      .domain(xExtent)
      .range([0, width]);

    const y = (d3 as any).scaleLinear()
      .domain([0, yMax * 1.1]) // 10% headroom
      .range([height, 0]);

    // Root Group
    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Grid Lines
    const makeXGrid = () => (d3 as any).axisBottom(x).ticks(5);
    const makeYGrid = () => (d3 as any).axisLeft(y).ticks(5);

    g.append("g")
      .attr("class", "grid-x")
      .attr("transform", `translate(0,${height})`)
      .call(makeXGrid().tickSize(-height).tickFormat(() => ""))
      .attr("stroke-opacity", 0.1);

    g.append("g")
      .attr("class", "grid-y")
      .call(makeYGrid().tickSize(-width).tickFormat(() => ""))
      .attr("stroke-opacity", 0.1);

    // Axes
    const xAxis = (d3 as any).axisBottom(x)
      .ticks(width > 600 ? 8 : 4)
      .tickFormat((d3 as any).timeFormat("%b %d") as any); // Month Date format

    const yAxis = (d3 as any).axisLeft(y)
      .ticks(5)
      .tickFormat((d: any) => {
          const val = d as number;
          if (val >= 10000000) return `${(val / 10000000).toFixed(1)}Cr`;
          if (val >= 100000) return `${(val / 100000).toFixed(0)}L`;
          if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
          return `${val}`;
      });

    g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(xAxis)
      .select(".domain").remove(); // Remove bottom line for cleaner look

    g.append("g")
      .call(yAxis)
      .select(".domain").remove(); // Remove left line

    // Line Generator
    const line = (d3 as any).line()
      .curve((d3 as any).curveMonotoneX)
      .x((d: any) => x(d.parsedDate))
      .y((d: any) => y(d.amount));

    // Area Generator (Optional, for single series usually, but can look good if low opacity)
    // Only adding area if single series to avoid clutter, or very subtle for multi
    const area = (d3 as any).area()
        .curve((d3 as any).curveMonotoneX)
        .x((d: any) => x(d.parsedDate))
        .y0(height)
        .y1((d: any) => y(d.amount));

    // Draw Series
    series.forEach((s, i) => {
        const seriesData = s.data.map(d => ({ ...d, parsedDate: parseDate(d.date) as Date })).sort((a,b) => a.parsedDate.getTime() - b.parsedDate.getTime());
        
        // Add Area (Subtle)
        g.append("path")
            .datum(seriesData)
            .attr("fill", s.color)
            .attr("fill-opacity", 0.05)
            .attr("d", area);

        // Add Line
        g.append("path")
            .datum(seriesData)
            .attr("fill", "none")
            .attr("stroke", s.color)
            .attr("stroke-width", 2.5)
            .attr("stroke-linejoin", "round")
            .attr("stroke-linecap", "round")
            .attr("d", line);
    });

    // --- Interaction / Tooltip ---
    const tooltip = (d3 as any).select(containerRef.current)
      .append("div")
      .style("position", "absolute")
      .style("visibility", "hidden")
      .style("background-color", "rgba(255, 255, 255, 0.95)")
      .style("padding", "12px")
      .style("border-radius", "8px")
      .style("border", "1px solid #e2e8f0")
      .style("box-shadow", "0 10px 15px -3px rgba(0, 0, 0, 0.1)")
      .style("pointer-events", "none")
      .style("font-size", "11px")
      .style("z-index", "10");

    const bisect = (d3 as any).bisector((d: any) => d.parsedDate).center;
    
    // Overlay rect for mouse events
    const overlay = g.append("rect")
      .attr("width", width)
      .attr("height", height)
      .attr("fill", "transparent")
      .style("cursor", "crosshair");

    // Vertical Focus Line
    const focusLine = g.append("line")
        .attr("stroke", "#94a3b8")
        .attr("stroke-dasharray", "4,4")
        .attr("y1", 0)
        .attr("y2", height)
        .style("opacity", 0);

    overlay
      .on("mousemove", (event: any) => {
        const [mx] = (d3 as any).pointer(event);
        const x0 = x.invert(mx);
        
        // Use first series for date finding (assuming uniform timeline)
        const sampleData = series[0].data.map(d => ({ ...d, parsedDate: parseDate(d.date) as Date }));
        const i = bisect(sampleData, x0);
        const selectedData = sampleData[i];
        
        if (!selectedData) return;

        const tx = x(selectedData.parsedDate);
        focusLine.attr("x1", tx).attr("x2", tx).style("opacity", 1);

        // Build Tooltip Content
        let html = `<div class="font-bold text-slate-700 mb-2 border-b border-slate-100 pb-1">${(d3 as any).timeFormat("%B %d, %Y")(selectedData.parsedDate)}</div>`;
        
        series.forEach(s => {
            // Find value for this series at this date
            const sData = s.data.map(d => ({ ...d, parsedDate: parseDate(d.date) as Date }));
            // We use the index i, assuming aligned data. If not aligned, we'd need to bisect each.
            // For now, assuming Dashboard generates aligned dates.
            const val = sData[i]?.amount || 0;
            html += `
                <div class="flex items-center justify-between gap-4 mb-1">
                    <div class="flex items-center">
                        <div class="w-2 h-2 rounded-full mr-2" style="background:${s.color}"></div>
                        <span class="text-slate-500">${s.name}</span>
                    </div>
                    <span class="font-mono font-bold text-slate-700">${formatINR(val)}</span>
                </div>
            `;
        });

        tooltip
            .html(html)
            .style("visibility", "visible")
            .style("top", "20px")
            .style("left", (mx + margin.left + 20 > width ? mx + margin.left - 180 : mx + margin.left + 20) + "px"); // Prevent overflow right
      })
      .on("mouseleave", () => {
        tooltip.style("visibility", "hidden");
        focusLine.style("opacity", 0);
      });

  }, [series]);

  return (
    <div ref={containerRef} className="w-full relative h-[300px] bg-white rounded-3xl">
      <svg 
        ref={svgRef} 
        className="w-full h-full" 
        style={{ overflow: 'visible' }}
      />
    </div>
  );
};
