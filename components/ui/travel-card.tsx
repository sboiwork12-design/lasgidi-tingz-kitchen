import * as React from 'react';
import { cn } from '../../lib/utils';
import { PlasticButton } from './plastic-button';

// Define the props for the TravelCard component
interface TravelCardProps extends React.HTMLAttributes<HTMLDivElement> {
  imageUrl: string;
  imageAlt: string;
  logo?: React.ReactNode;
  title: string;
  location: string;
  overview: string;
  price: number;
  pricePeriod: string;
  onBookNow: () => void;
}

const TravelCard = React.forwardRef<HTMLDivElement, TravelCardProps>(
  (
    {
      className,
      imageUrl,
      imageAlt,
      logo,
      title,
      location,
      overview,
      price,
      pricePeriod,
      onBookNow,
      ...props
    },
    ref
  ) => {
    const [added, setAdded] = React.useState(false);

    const handleBookNow = (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      onBookNow();
      setAdded(true);
      setTimeout(() => {
        setAdded(false);
      }, 1500);
    };

    return (
      <div
        ref={ref}
        className={cn(
          "group relative w-full h-full overflow-hidden rounded-xl border border-border bg-card shadow-lg",
          "transition-all duration-300 ease-in-out hover:shadow-2xl hover:-translate-y-2",
          className
        )}
        style={{ minHeight: '440px' }}
        {...props}
      >
        {/* Background Image with Zoom Effect on Hover */}
        <img
          src={imageUrl}
          alt={imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-in-out group-hover:scale-110 dcard-img-el"
        />

        {/* Gradient Overlay for Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/25"></div>

        {/* Content Container */}
        <div className="relative flex h-full min-h-[440px] flex-col justify-between p-6 text-card-foreground">
          {/* Top Section: Logo / Badge */}
          <div className="flex items-start justify-between">
             {logo ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/40 backdrop-blur-sm">
                   {logo}
                </div>
             ) : <div />}
             
             <div className="rounded-full border border-[#D4A520]/30 bg-black/60 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#D4A520] backdrop-blur-sm">
               Pre-Order
             </div>
          </div>
          
          {/* Middle & Bottom Section: Details and Button (Always fully showing and visible!) */}
          <div className="mt-auto space-y-4 pt-12">
            <div>
              <h3 className="text-2xl font-bold text-white tracking-tight dcard-name">{title}</h3>
              <p className="text-xs text-white/60 mt-1">{location}</p>
            </div>
            
            <div>
              <p className="text-xs text-white/80 leading-relaxed line-clamp-3 dcard-desc">
                {overview}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div className="flex flex-col">
                <span className="text-2xl font-extrabold text-white font-sans">${price}</span>
                <span className="text-[9px] uppercase tracking-wider text-[#D4A520] font-bold">CAD</span>
              </div>
              <div onClick={(e) => e.stopPropagation()} className="z-20 relative w-44">
                <PlasticButton 
                  onClick={handleBookNow}
                  text={added ? "Added! 🍲" : "Pre-Order"}
                  className="w-full text-center"
                  disabled={added}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
);
TravelCard.displayName = "TravelCard";

export { TravelCard };
