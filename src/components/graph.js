import React, { useId } from 'react';

import Graph from 'react-graph-vis';

import { getGraphOptions } from '../utils';

export const GraphComp = ({ graph, options, events, graphRef }) => {
    const id = useId(); //react-graph-vis otherwise makes a random id, which differs between the server's HTML and the client

    return (
        <div className='graph-border'>
            <Graph
                identifier={id}
                graph={graph}
                options={{ ...getGraphOptions(), ...options }}
                events={events}
                getNetwork={(network) => {
                    graphRef.current = network;
                }}
            />
        </div>
    );
};
