import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { MINDMAP_DATA } from '../constants';

interface MindMapProps {
    width?: number;
    height?: number;
}

export const MindMapVisualization: React.FC<MindMapProps> = ({ width: initialWidth = 1200, height: initialHeight = 800 }) => {
    const svgRef = useRef<SVGSVGElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!svgRef.current || !containerRef.current) return;

        // Dynamic sizing based on modal container
        const { width, height } = containerRef.current.getBoundingClientRect();
        const effectiveWidth = Math.max(width, initialWidth);
        const effectiveHeight = Math.max(height, initialHeight);

        const svg = (d3 as any).select(svgRef.current);
        svg.selectAll("*").remove(); // Clear previous render

        // Setup Zoom Behavior
        const zoom = (d3 as any).zoom()
            .scaleExtent([0.5, 3])
            .on("zoom", (event: any) => {
                g.attr("transform", event.transform);
            });

        svg.call(zoom as any);

        const root = (d3 as any).hierarchy(MINDMAP_DATA);
        // Adjust tree layout for a wider, more readable spread
        const treeLayout = (d3 as any).tree().size([effectiveHeight - 100, effectiveWidth - 400]);
        treeLayout(root);

        const g = svg.append("g");

        // Center the visualization initially
        const initialTransform = (d3 as any).zoomIdentity.translate(150, 50).scale(0.9);
        svg.call(zoom.transform as any, initialTransform);

        // Links with smooth curves
        g.selectAll(".link")
            .data(root.links())
            .enter()
            .append("path")
            .attr("class", "link")
            .attr("d", (d3 as any).linkHorizontal()
                .x((d: any) => d.y)
                .y((d: any) => d.x) as any
            )
            .attr("fill", "none")
            .attr("stroke", "#cbd5e1")
            .attr("stroke-width", 2)
            .attr("stroke-opacity", 0.6);

        // Nodes
        const nodes = g.selectAll(".node")
            .data(root.descendants())
            .enter()
            .append("g")
            .attr("class", (d: any) => "node" + (d.children ? " node--internal" : " node--leaf"))
            .attr("transform", (d: any) => `translate(${d.y},${d.x})`)
            .style("cursor", "pointer");

        // Glow effect for nodes
        const filter = svg.append("defs")
            .append("filter")
            .attr("id", "glow");
        filter.append("feGaussianBlur")
            .attr("stdDeviation", "2.5")
            .attr("result", "coloredBlur");
        const feMerge = filter.append("feMerge");
        feMerge.append("feMergeNode").attr("in", "coloredBlur");
        feMerge.append("feMergeNode").attr("in", "SourceGraphic");

        nodes.append("circle")
            .attr("r", (d: any) => d.depth === 0 ? 10 : 7)
            .attr("fill", (d: any) => {
                if (d.depth === 0) return "#4f46e5"; // Root
                if (d.children) return "#6366f1";   // Branches
                return "#10b981";                   // Leaves
            })
            .attr("stroke", "#fff")
            .attr("stroke-width", 2.5)
            .style("filter", "url(#glow)");

        // Labels
        nodes.append("text")
            .attr("dy", ".35em")
            .attr("x", (d: any) => d.children ? -18 : 18)
            .style("text-anchor", (d: any) => d.children ? "end" : "start")
            .text((d: any) => d.data.name)
            .style("font-size", (d: any) => d.depth === 0 ? "16px" : "12px")
            .style("font-weight", (d: any) => d.depth <= 1 ? "900" : "700")
            .style("font-family", "Inter, sans-serif")
            .style("text-transform", "uppercase")
            .style("letter-spacing", "0.02em")
            .style("fill", (d: any) => d.depth === 0 ? "#0f172a" : "#475569")
            .style("pointer-events", "none")
            .style("paint-order", "stroke")
            .style("stroke", "#fff")
            .style("stroke-width", "3px");

    }, [initialWidth, initialHeight]);

    return (
        <div ref={containerRef} className="w-full h-full min-h-[500px] flex items-center justify-center relative overflow-hidden">
            <div className="absolute top-4 left-4 z-10 bg-white/80 backdrop-blur px-3 py-1.5 rounded-lg border border-slate-200 text-[9px] font-black uppercase text-slate-400 tracking-widest pointer-events-none">
                Drag to Pan • Scroll to Zoom
            </div>
            <svg 
                ref={svgRef} 
                className="w-full h-full cursor-move"
                style={{ minHeight: '100%' }}
            ></svg>
        </div>
    );
};