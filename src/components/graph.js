import React, { useEffect, useId, useMemo, useRef } from 'react';

import Graph from 'react-graph-vis';

import { getGraphOptions } from '../utils';

// vis-network options for drawing edges: dragging from one node to another calls
// onDrawEdgeRef.current(from, to). vis-network only proposes the edge, which isn't added
const drawingOptions = (onDrawEdgeRef) => ({
    manipulation: {
        enabled: false,
        addEdge: ({ from, to }, callback) => {
            if (from !== to) onDrawEdgeRef.current(from, to);
            callback(null);
        },
    },
});

// Keeps vis-network's add-edge mode on, so that dragging from a node draws an edge
// rather than moving the node (dragging empty space still pans). vis-network leaves
// the mode whenever its data changes, so it's entered again each time.
// "_dataChanged" is vis-network's own event, run after it has left the mode.
// Returns a function that stops drawing, so that dragging moves nodes again.
const keepDrawingEdges = (network) => {
    const drawEdges = () => network.addEdgeMode();
    drawEdges();
    network.on("_dataChanged", drawEdges);
    return () => {
        network.off("_dataChanged", drawEdges);
        network.disableEditMode();
    };
};

// Draws the network once more whenever it settles. Replacing edges (as react-graph-vis does with any that
// change) makes the hierarchical layout move the nodes away and back, and a frame leaves out the nodes
// whose bounding box, from when they were last drawn, was out of view then; with no frame after it, they'd stay out.
// Returns a function that stops it.
const redrawOnceSettled = (network) => {
    const redraw = () => network.redraw();
    network.on("stabilized", redraw);
    return () => network.off("stabilized", redraw);
};

// onDrawEdge(from, to), if given, is called when an edge is drawn by dragging from one node to another
// children go over the canvas, and are made after the network, in graphRef
export const GraphComp = ({ graph, options, events, graphRef, onDrawEdge, children }) => {
    const id = useId(); //react-graph-vis otherwise makes a random id, which differs between the server's HTML and the client

    const onDrawEdgeRef = useRef(onDrawEdge);
    onDrawEdgeRef.current = onDrawEdge;
    const drawsEdges = Boolean(onDrawEdge);
    // stable, as react-graph-vis sets the options again whenever they change, which would leave add-edge mode
    const allOptions = useMemo(
        () => ({ ...getGraphOptions(), ...options, ...(drawsEdges ? drawingOptions(onDrawEdgeRef) : {}) }),
        [options, drawsEdges]
    );

    // after react-graph-vis has made the network and set its options
    useEffect(() => {
        if (drawsEdges) return keepDrawingEdges(graphRef.current);
    }, [drawsEdges, graphRef]);

    useEffect(() => redrawOnceSettled(graphRef.current), [graphRef]);

    return (
        <div className='graph-border'>
            <Graph
                identifier={id}
                graph={graph}
                options={allOptions}
                events={events}
                getNetwork={(network) => {
                    graphRef.current = network;
                }}
            />
            {children}
        </div>
    );
};
