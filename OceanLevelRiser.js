// Leaflet displays the map. Elevation tiles encode terrain heights as RGB.
// Decoded elevations are retained so moving the slider requires no new download.
const map = L.map("map").setView([20, 0], 2);

L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 25,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let seaLevel = 0;
const loadedTiles = new Set();

// Redraw one elevation tile using the current sea level.
function paintTile(tile) {
  const context = tile.getContext("2d");
  const output = context.createImageData(256, 256);
  const elevations = tile.elevations;

  for (let pixel = 0; pixel < elevations.length; pixel++) {
    const index = pixel * 4;
    if (elevations[pixel] <= seaLevel) {
      output.data[index] = 0;
      output.data[index + 1] = 120;
      output.data[index + 2] = 255;
      output.data[index + 3] = 150;
    }
    // Other pixels remain transparent.
  }

  context.putImageData(output, 0, 0);
}

const ElevationOverlay = L.GridLayer.extend({
  createTile: function (coords, done) {
    const tile = document.createElement("canvas");
    tile.width = 256;
    tile.height = 256;
    const image = new Image();
    image.crossOrigin = "anonymous";

    image.onload = function () {
      try {
        const context = tile.getContext("2d", {
          willReadFrequently: true
        });

        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, 256, 256).data;
        tile.elevations = new Float32Array(256 * 256);

        for (let pixel = 0; pixel < tile.elevations.length; pixel++) {
          const index = pixel * 4;
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          // Decode Terrarium RGB values into elevation in meters.
          tile.elevations[pixel] = red * 256 + green + blue / 256 - 32768;
        }

        if (!tile.discarded) {
          loadedTiles.add(tile);
          paintTile(tile);
        }

        done(null, tile);
      } catch (error) {
        done(error, tile);
      }
    };

    image.onerror = function () {
      done(new Error("Elevation tile failed to load"), tile);
    };

    image.src = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" +
      `${coords.z}/${coords.x}/${coords.y}.png`;
    return tile;
  }
});

const elevationOverlay = new ElevationOverlay({
  tileSize: 256,
  maxZoom: 15,
  attribution:
    'Elevation: <a href="https://registry.opendata.aws/terrain-tiles/">' +
    'Mapzen Terrain Tiles</a>'
});

// Remove tiles that Leaflet no longer retains.
elevationOverlay.on("tileunload", function (event) {
  event.tile.discarded = true;
  loadedTiles.delete(event.tile);
});

elevationOverlay.on("tileerror", function () {
  document.getElementById("status").textContent =
    "Some elevation tiles could not load.";
});

elevationOverlay.addTo(map);

const slider = document.getElementById("sea-level");
const label = document.getElementById("level-label");
let pendingFrame = null;

slider.addEventListener("input", function () {
  seaLevel = Number(slider.value);
  label.textContent = `${seaLevel} m`;

  // Combine rapid slider events into one redraw per frame.
  if (pendingFrame === null) {
    pendingFrame = requestAnimationFrame(function () {
      loadedTiles.forEach(paintTile);
      pendingFrame = null;
    });
  }
});
