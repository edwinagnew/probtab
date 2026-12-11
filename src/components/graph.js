import React, { useId, useMemo, useRef } from 'react';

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
const keepDrawingEdges = (network) => {
    network.addEdgeMode();
    network.on("_dataChanged", () => network.addEdgeMode());
};

// onDrawEdge(from, to), if given, is called when an edge is drawn by dragging from one node to another
export const GraphComp = ({ graph, options, events, graphRef, onDrawEdge }) => {
    const id = useId(); //react-graph-vis otherwise makes a random id, which differs between the server's HTML and the client

    const onDrawEdgeRef = useRef(onDrawEdge);
    onDrawEdgeRef.current = onDrawEdge;
    const drawsEdges = Boolean(onDrawEdge);
    // stable, as react-graph-vis sets the options again whenever they change, which would leave add-edge mode
    const allOptions = useMemo(
        () => ({ ...getGraphOptions(), ...options, ...(drawsEdges ? drawingOptions(onDrawEdgeRef) : {}) }),
        [options, drawsEdges]
    );

    return (
        <div className='graph-border'>
            <Graph
                identifier={id}
                graph={graph}
                options={allOptions}
                events={events}
                getNetwork={(network) => {
                    graphRef.current = network;
                    if (drawsEdges) keepDrawingEdges(network);
                }}
            />
        </div>
    );
};
