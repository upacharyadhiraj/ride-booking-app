import { Bike, Car, CarFront, Truck } from 'lucide-react';

export default function VehicleIcon({ type, size = 22 }) {
  switch (type) {
    case 'BIKE':
      return <Bike size={size} />;
    case 'AUTO':
      return <CarFront size={size} />;
    case 'XUV':
      return <Truck size={size} />;
    case 'MINI':
    case 'SEDAN':
    default:
      return <Car size={size} />;
  }
}
