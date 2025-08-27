
export interface ShopPrice {
  shopName: string;
  price: number;
  url: string;
}

export interface WhiskyPriceAnalysis {
  whiskyName: string;
  prices: ShopPrice[];
}

export interface GroundingChunk {
  web: {
    uri: string;
    title: string;
  };
}

export enum Verdict {
  GREAT_DEAL = "Great Deal",
  GOOD_DEAL = "Good Deal",
  AVERAGE = "Average Price",
  EXPENSIVE = "A Bit Pricey",
  OVERPRICED = "Overpriced"
}
