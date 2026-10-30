var json = {
    "$schema": "https://vega.github.io/schema/vega-lite/v6.json",

    "title": "Atmospheric CO₂ vs. Ocean Level Rise",
    "width": 500,
    "height": 500,

    "layer": [
        {
            // Atmospheric CO₂ data
            "data": {
                "url": "CSVFiles/CO2InAtmosphereByYearByPPM1959to2019.csv",
                "format": { "type": "csv" }
            },
            "transform": [
                { "filter": "datum.year >= 1959" },
                {
                    "calculate": "datum.x - 4.36",
                    "as": "rise_since_1959"
                }
            ],
            "mark": {
                "type": "line",
                "color": "#85C5A6",
                "strokeWidth": 2
            },

            "encoding": {
                "x": {
                    "field": "year",
                    "type": "quantitative",
                    "title": "Year",
                    "scale": { "zero": false },
                    "axis": { "format": "d" }
                },

                "y": {
                    "field": "co2",
                    "type": "quantitative",
                    "title": "Atmospheric CO₂ (ppm)",
                    "scale": { "zero": false },
                    "axis": {
                        "titleColor": "#85C5A6",
                        "orient": "left"
                    }
                },
            }
        },

        {
            // Sea level data
            "data": {
                "url": "CSVFiles/SeaLevelRiseByYear1880to2019inInches.csv",
                "format": { "type": "csv" }
            },
            "transform": [
                { "filter": "datum.year >= 1959" }
            ],
            "mark": {
                "type": "line",
                "color": "#85A9C5",
                "strokeWidth": 2
            },

            "encoding": {
                "x": {
                    "field": "year",
                    "type": "quantitative",
                    "title": "Year",
                    "scale": { "zero": false },
                    "axis": { "format": "d" }
                },

                "y": {
                    "field": "sea_level",
                    "type": "quantitative",
                    "title": "Ocean Level Rise (total inches since 1880)",
                    "scale": { "zero": false },
                    "axis": {
                        "titleColor": "#85A9C5",
                        "orient": "right",
                        "grid": false
                    }
                }

            }
        },
        {
            // Vertical guide follows the nearest year under the mouse
            "data": {
                "url": "CSVFiles/CO2InAtmosphereByYearByPPM1959to2019.csv",
                "format": {
                    "type": "csv",
                    "parse": { "year": "number" }
                }
            },
            "transform": [
                { "filter": "datum.year >= 1959" }
            ],
            "mark": {
                "type": "rule",
                "color": "#c387cc",
                "strokeWidth": 1.5
            },
            "encoding": {
                "x": { "field": "year", "type": "quantitative" },
                "opacity": {
                    "condition": { "param": "hoverYear", "empty": false, "value": 1 },
                    "value": 0
                }
            }
        },
        {
            // Start with the CO₂ file: one row per year
            "data": {
                "url": "CSVFiles/CO2InAtmosphereByYearByPPM1959to2019.csv",
                "format": {
                    "type": "csv",
                    "parse": {
                        "year": "number",
                        "co2": "number"
                    }
                }
            },

            "transform": [
                // Only include years from 1959 onward
                { "filter": "datum.year >= 1959" },

                // Find the sea level value for the same year
                {
                    "lookup": "year",
                    "from": {
                        "data": {
                            "url": "CSVFiles/SeaLevelRiseByYear1880to2019inInches.csv",
                            "format": {
                                "type": "csv",
                                "parse": {
                                    "year": "number",
                                    "sea_level": "number"
                                }
                            }
                        },
                        "key": "year",
                        "fields": ["sea_level"]
                    }
                },

                // Define the left and right edges of each year's strip
                { "calculate": "datum.year - 0.5", "as": "yearStart" },
                { "calculate": "datum.year + 0.5", "as": "yearEnd" },
                { "calculate": "datum.sea_level - 4.358", "as": "rise_since_1959" }
            ],

            // Almost invisible, but still able to detect mouse hovering
            "params": [
                {
                    "name": "hoverYear",
                    "select": {
                        "type": "point",
                        "fields": ["year"],
                        "nearest": true,
                        "on": "mousemove",
                        "clear": "mouseout"
                    }
                }
            ],

            "mark": {
                "type": "rect",
                "opacity": 0.001,
                "clip": true
            },

            "encoding": {
                "x": {
                    "field": "yearStart",
                    "type": "quantitative",
                    "title": "Year",
                    "scale": {
                        "domain": [1959, 2019],
                        "nice": false
                    },
                    "axis": { "format": "d" }
                },

                "x2": {
                    "field": "yearEnd"
                },

                "tooltip": [
                    {
                        "field": "year",
                        "type": "quantitative",
                        "title": "Year",
                        "format": "d"
                    },
                    {
                        "field": "co2",
                        "type": "quantitative",
                        "title": "CO₂ (ppm)",
                        "format": ".2f"
                    },
                    {
                        "field": "sea_level",
                        "type": "quantitative",
                        "title": "Sea level rise (inches)",
                        "format": ".2f"
                    },
                    {
                        "field": "rise_since_1959",
                        "type": "quantitative",
                        "title": "Inches gained since 1959",
                        "format": ".2f"
                    }
                ]
            }
        }

    ],

    "resolve": {
        "scale": {
            "y": "independent"
        }
    }
};

vegaEmbed("#vis", json)
    .catch(error => console.error("Could not render Viz2:", error));