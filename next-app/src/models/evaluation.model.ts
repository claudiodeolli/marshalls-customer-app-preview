export interface Evaluation {
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface EvaluationInput {
  rating: number;
  comment: string;
}
