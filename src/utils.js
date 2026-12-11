import { chevron } from './arrowheads';



const FAKE_INFINITY = 100000;


  
  export function build_weighted_connectivities(edges) {
    //builds 2d dictionary 
  
    const cons = {};
    for (const e of edges){
      if (cons[e.from] === undefined){
        cons[e.from] = [];
      }
      cons[e.from].push(e);
    }
  
    return cons;
  }
  
  export function is_connected(cons, n1, n2){
    
    //basic falsity check for n1 having no connections
    if (!(n1 in cons)){
      return false;
    }
    //basic truth check that n1 is immediately connected to n2
    const neighbours = cons[n1].map(({ to }) => to);
    
    if (neighbours.includes(n2)){
      return true;
    }

    for (const n_mid of cons[n1]){
      
      if (is_connected(cons, n_mid.to, n2)){
        return true;
      } 
    }

    return false;
  }

  export function best_connect(all_cons, currents, n1, n2){
    
    //can assume that n1 -*> n2. Want to find best explanation of why, but not include any paths that go through currents
    var best_cost = FAKE_INFINITY;
    var best_path = [];

    for (const connection of all_cons[n1]){ 
      if (connection.to === n2 && connection.complicatedness < best_cost){ //if directly connected, keep track of direction connection
        best_cost = connection.complicatedness;
        best_path = [connection];
      }

      else if (is_connected(all_cons, connection.to, n2)){ //if recursively connected, add connection to recursive best path
        
        if( currents.includes(connection.to)){
          //console.log("prevented mid curr", connection);
          return [[], -FAKE_INFINITY];
        }
        
        const [mid_cons, mid_cost] = best_connect(all_cons, currents, connection.to, n2);
        if (connection.complicatedness + mid_cost < best_cost){
          best_cost = connection.complicatedness + mid_cost;
          best_path = [connection, ...mid_cons];
        }
      }
    }
    return [best_path, best_cost];
  }


  //edges to draw between the displayed nodes, each with the best path explaining it
  export function displayEdges(cons, displayed) {
    const edges = [];
    for (const n1 of displayed){
      for (const n2 of displayed){
        if (n1 !== n2 && is_connected(cons, n1, n2)){
          const [best_path, best_cost] = best_connect(cons, displayed, n1, n2);
          if (best_cost >= 0){ //otherwise intentionally avoided
            edges.push({ from: n1, to: n2, path: best_path });
          }
        }
      }
    }
    return edges;
  }

  export const EDGE_COLOUR = "#000000";

  export function getGraphOptions() {
    return {
        width: "100%",
        height: "100%",
    
        nodes: {
          borderWidth: 0.5,
          borderWidthSelected: 1,
          color: {
            border: '#999999',
            background: '#FFFFFF',
            highlight: {
              border: '#555555',
              background: '#F2F2F2'
            },
            hover: {
              border: '#555555',
              background: '#FFFFFF'
            }
          },
        },
    
        edges: {
          color: EDGE_COLOUR,
          width: 1.2,
          arrows: { to: chevron(EDGE_COLOUR) },
        },
    
        interaction: {
          hover: true,
          hoverConnectedEdges: false,
          selectConnectedEdges: false,
          navigationButtons: false, // doesn't seem to be working when true, but would be cool
          zoomSpeed: 0.7,
          tooltipDelay: 200,
          keyboard: true
        },
    
        layout: {
          hierarchical: {
            direction: 'DU',        // UD, DU, LR, RL
            sortMethod: 'directed',  // hubsize, directed
            nodeSpacing: 160,
          }
        },
        physics: {
          solver: "hierarchicalRepulsion",
          hierarchicalRepulsion: {
            springLength: 250,
            springConstant: 0.002, // weak springs: dragging a node only tugs its neighbours a little
            damping: 0.3, // settles without oscillating
            nodeDistance: 160
          }
        }
      };
  }

  export function recentreGraph(graph) {
    graph.fit({animation:{duration:450, easingFunction:"easeInOutQuad"}});
  }


  export function makeTooltip(text){
    //https://visjs.github.io/vis-network/examples/network/other/html-in-titles.html
    //const container = document.createElement("pre");
    //container.innerText = text;
    //return container;
    
    return text;
  }
