export async function calcularDistancia(origen, destino) {
  return new Promise((resolve, reject) => {
    const service = new google.maps.DistanceMatrixService();

    service.getDistanceMatrix(
      {
        origins: [origen],
        destinations: [destino],
        travelMode: google.maps.TravelMode.DRIVING,
        unitSystem: google.maps.UnitSystem.METRIC,
      },
      (response, status) => {
        if (status !== "OK") {
          reject("Error al calcular distancia");
          return;
        }

        const distancia = response.rows[0].elements[0].distance.value; // metros
        resolve(distancia / 1000); // km
      }
    );
  });
}
