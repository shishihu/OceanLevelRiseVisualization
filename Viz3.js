const json = {
    "$schema": "https://vega.github.io/schema/vega-lite/v6.json",
    "width": 600,
    "height": 400,

    "data": {
        "url": "CSVFiles/CO2ByEnergySource.csv",
        "format": {
            "type": "csv",
            "parse": {
                "fossil_fuels": "number",
                "solar": "number",
                "wind": "number",
                "nuclear": "number"
            }
        }
    },

    "transform": [
        {
            "fold": ["fossil_fuels", "solar", "wind", "nuclear"],
            "as": ["source", "emissions"]
        },
        {
            // Give each source a readable display name.
            "calculate":
                "datum.source === 'fossil_fuels' ? 'Fossil fuels' : " +
                "datum.source === 'solar' ? 'Solar' : " +
                "datum.source === 'wind' ? 'Wind' : 'Nuclear'",
            "as": "sourceLabel"
        }
    ],
    //Weird trick to get 2 graphs next to each other
    "hconcat": [
        {
            "title": "Logarithmic scale",
            "width": 350,
            "height": 400,

            "mark": {
                "type": "bar",
                "cornerRadiusTopLeft": 4,
                "cornerRadiusTopRight": 4
            },

            "encoding": {
                "x": {
                    "field": "sourceLabel",
                    "type": "nominal",
                    "title": "Energy source (tons/GWh)",
                    "sort": ["Fossil fuels", "Solar", "Wind", "Nuclear"],
                    "axis": { "labelAngle": 0 }
                },

                "y": {
                    "field": "emissions",
                    "type": "quantitative",
                    "title": "Emissions (log scale)",
                    "scale": {
                        "type": "log",
                        "domain": [1, 1000],
                        "zero": false,
                        "nice": false
                    },
                    "axis": {
                        "values": [1, 10, 100, 1000],
                        "format": ","
                    }
                },

                "y2": { "datum": 1 },

                "color": {
                    "field": "sourceLabel",
                    "type": "nominal",
                    "scale": {
                        "domain": ["Fossil fuels", "Solar", "Wind", "Nuclear"],
                        "range": ["#666666", "#E6AC22", "#58A879", "#638BC4"]
                    },
                    "legend": null
                },

                "tooltip": [
                    {
                        "field": "sourceLabel",
                        "type": "nominal",
                        "title": "Energy source"
                    },
                    {
                        "field": "emissions",
                        "type": "quantitative",
                        "title": "Emissions",
                        "format": ".1f"
                    }
                ]
            }
        },

        {
            "title": "Linear scale",
            "width": 350,
            "height": 400,

            "mark": {
                "type": "bar",
                "cornerRadiusTopLeft": 4,
                "cornerRadiusTopRight": 4
            },

            "encoding": {
                "x": {
                    "field": "sourceLabel",
                    "type": "nominal",
                    "title": "Energy source (tons/GWh)",
                    "sort": ["Fossil fuels", "Solar", "Wind", "Nuclear"],
                    "axis": { "labelAngle": 0 }
                },

                "y": {
                    "field": "emissions",
                    "type": "quantitative",
                    "title": "Emissions (linear scale)",
                    "scale": {
                        "type": "linear",
                        "zero": true
                    }
                },

                "y2": { "datum": 0 },

                "color": {
                    "field": "sourceLabel",
                    "type": "nominal",
                    "scale": {
                        "domain": ["Fossil fuels", "Solar", "Wind", "Nuclear"],
                        "range": ["#666666", "#E6AC22", "#58A879", "#638BC4"]
                    },
                    "legend": null
                },

                "tooltip": [
                    {
                        "field": "sourceLabel",
                        "type": "nominal",
                        "title": "Energy source"
                    },
                    {
                        "field": "emissions",
                        "type": "quantitative",
                        "title": "Emissions",
                        "format": ".1f"
                    }
                ]
            }
        }
    ],

    "background": "#ADC4ED",

    "spacing": 35,

    "config": {
        "view": {
            "fill": "white",
            "stroke": "#999"
        }
    },

    "resolve": {
        "scale": {
            "y": "independent"
        }
    }
};

vegaEmbed("#vis", json).catch(error => console.error("Could not render Viz3:", error));