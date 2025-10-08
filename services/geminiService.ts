
import { GoogleGenAI, Modality } from "@google/genai";

/**
 * Enhances a photo and generates a caption using a multi-modal model.
 * @param base64Image The base64 encoded image string.
 * @param mimeType The MIME type of the image.
 * @param apiKey The user's Gemini API key.
 * @returns A promise that resolves to an object with the enhanced image (base64) and a caption.
 */
export async function enhancePhotoWithCaption(base64Image: string, mimeType: string, apiKey: string): Promise<{ enhancedImage: string; caption: string; }> {
    if (!apiKey) throw new Error("API key is required.");
    const ai = new GoogleGenAI({ apiKey });
    
    const model = 'gemini-2.5-flash-image';
    const prompt = 'Enhance this real estate photo: improve lighting, increase vibrancy, and de-clutter slightly for a clean look. Also, provide a short, appealing caption for this room.';

    const response = await ai.models.generateContent({
        model: model,
        contents: {
            parts: [
                {
                    inlineData: {
                        data: base64Image,
                        mimeType: mimeType,
                    },
                },
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    let enhancedImage = '';
    let caption = 'Caption not generated.';

    // Safely access parts, response can be undefined.
    const parts = response?.candidates?.[0]?.content?.parts;
    if (parts) {
        for (const part of parts) {
            if (part.text) {
                caption = part.text;
            } else if (part.inlineData) {
                enhancedImage = part.inlineData.data;
            }
        }
    }


    if (!enhancedImage) {
        throw new Error("Image enhancement failed to produce an image.");
    }

    return { enhancedImage, caption };
}

/**
 * Generates a virtually staged image from a text prompt.
 * @param prompt The text prompt describing the desired image.
 * @param apiKey The user's Gemini API key.
 * @returns A promise that resolves to the base64 encoded generated image.
 */
export async function generateStagedImage(prompt: string, apiKey: string): Promise<string> {
    if (!apiKey) throw new Error("API key is required.");
    const ai = new GoogleGenAI({ apiKey });
    
    const model = 'imagen-4.0-generate-001';
    
    const response = await ai.models.generateImages({
        model: model,
        prompt: prompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '16:9',
        },
    });

    const generatedImage = response.generatedImages[0]?.image?.imageBytes;
    if (!generatedImage) {
        throw new Error("Image generation failed.");
    }
    
    return generatedImage;
}

/**
 * Generates a property listing description from a text prompt.
 * @param prompt The detailed prompt for the listing.
 * @param apiKey The user's Gemini API key.
 * @returns A promise that resolves to the generated text description.
 */
export async function generateListingDescription(prompt: string, apiKey: string): Promise<string> {
    if (!apiKey) throw new Error("API key is required.");
    const ai = new GoogleGenAI({ apiKey });
    
    const model = 'gemini-2.5-flash';

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
    });

    return response.text;
}
