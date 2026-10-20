var json = {
    "$schema": "https://vega.github.io/schema/vega-lite/v6.json",
    "description": "A dual axis chart, created by setting y's scale resolution to `\"independent\"`",
    "width": 500,
    "height": 500,
    "data": {
        "url": "CSVFiles/SeaLevelRiseByYear1880to2019inInches.csv",
        "format": {
            "type": "csv"
        }
    },
    "mark": "line",
    "encoding": {
        "x": {
            "timeUnit": "year",
            "field": "date",
            "axis": { "format": "%b", "title": null }
        }
    },
    "layer": [
        {
            "mark": { "opacity": 0.3, "type": "area", "color": "#85C5A6" },
            "encoding": {
                "x": {
                    "field": "year",
                    "type": "quantitative",
                    "title": "Year"
                },
                "y": {
                    "aggregate": "x",
                    "field": "temp_max",
                    "scale": { "domain": [0, 30] },
                    "title": "Greenhouse Gas Emissions (Mton CO2eq)",
                    "axis": { "titleColor": "#85C5A6" }
                },
                "y2": { "aggregate": "average", "field": "temp_min" }
            }
        },
        {
            "mark": { "stroke": "#85A9C5", "type": "line", "interpolate": "monotone" },
            "encoding": {
                "y": {
                    "aggregate": "average",
                    "field": "precipitation",
                    "title": "Ocean Level Rise (inches)",
                    "axis": { "titleColor": "#85A9C5" }
                }
            }
        }
    ],
    "resolve": { "scale": { "y": "independent" } },
    "title": "GHG Emissions vs Ocean Level Rise"

}
vegaEmbed('#vis', json)
    .catch(error => console.error("Could not render Viz2:", error));