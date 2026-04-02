// src/utils/sentimentModel.js 
import { pipeline } from '@xenova/transformers'; 

let classifier = null; 
let loadingPromise = null; 

// Load model once (singleton) 
export async function loadModel() { 
 if (classifier) return classifier; 

  if (!loadingPromise) 
    { loadingPromise = pipeline( 
      'sentiment-analysis', 
      'Xenova/bert-base-multilingual-uncased-sentiment' ); 
    } classifier = await loadingPromise; 
    
  return classifier; } 
  
// Run inference 
export async function analyzeHeadline(title) { 
  if (!title) return null; 
  
  const model = await loadModel(); 
  const result = await model(title); 
  
  const label = result[0].label.toLowerCase(); 
  const score = result[0].score; 
  
  let sentiment = "neutral"; 
  if (label.includes("positive")) sentiment = "bullish"; 
  if (label.includes("negative")) sentiment = "bearish"; 
  
  // Impact heuristic (combine confidence + length importance) 
  const impact = Math.min(100, Math.round(score * 100)); 
  return { 
    sentiment, 
    confidence: Math.round(score * 100), 
    impact 
  }; 
}
