import { Client } from "@gradio/client";

export class TryOnError extends Error {}

export interface RunTryOnParams {
  /** The current public *.gradio.live URL from the user's live Colab session. */
  endpointUrl: string;
  /** Fixed base model photo (front-facing, arms slightly open). */
  personImage: Blob;
  /** The single garment photo to try on (flat-lay or product photo works). */
  garmentImage: Blob;
  /** Short description of the garment, e.g. "brown corduroy overshirt". Improves results. */
  garmentDescription: string;
  /** 20-40, default 30. Higher = better quality, slower. */
  denoiseSteps?: number;
  /** Fixed seed for reproducible results, or leave undefined for random-ish default. */
  seed?: number;
}

export interface RunTryOnResult {
  /** URL (blob: or remote) of the generated photoreal try-on image. */
  imageUrl: string;
}

/**
 * Calls a self-hosted IDM-VTON Gradio Space (e.g. run via the camenduru Colab
 * notebook with `.launch(share=True)`) to generate a photoreal try-on image.
 *
 * This targets the `api_name="tryon"` endpoint from yisol/IDM-VTON's app.py,
 * whose inputs are, in order:
 *   [human_editor_dict, garment_image, prompt, auto_mask, auto_crop, denoise_steps, seed]
 *
 * NOTE: because this runs on a free, self-hosted, ever-changing Colab URL,
 * calls can be slow (30-90s+ on a T4 GPU) or fail if the Colab session has
 * stopped. If the exact input/output shape has drifted from what's documented
 * here, check the endpoint's own `{url}/?view=api` page and adjust the calls
 * in `client.predict(...)` below to match.
 */
export async function runVirtualTryOn({
  endpointUrl,
  personImage,
  garmentImage,
  garmentDescription,
  denoiseSteps = 30,
  seed = 42,
}: RunTryOnParams): Promise<RunTryOnResult> {
  if (!endpointUrl) {
    throw new TryOnError("No try-on endpoint URL set. Paste your live Colab URL in Profile settings first.");
  }

  let client: Client;
  try {
    client = await Client.connect(endpointUrl);
  } catch (err) {
    throw new TryOnError(
      "Couldn't reach the try-on endpoint. Make sure your Colab notebook is still running and the URL in Profile is current."
    );
  }

  try {
    const result = await client.predict("/tryon", {
      dict: {
        background: personImage,
        layers: [],
        composite: null,
      },
      garm_img: garmentImage,
      prompt: garmentDescription,
      is_checked: true, // use auto-generated mask
      is_checked_crop: false, // no auto-crop
      denoise_steps: denoiseSteps,
      seed,
    });

    const data = result.data as unknown[];
    const output = data?.[0] as { url?: string; path?: string } | string | undefined;

    const imageUrl =
      typeof output === "string" ? output : output?.url ?? output?.path;

    if (!imageUrl) {
      throw new TryOnError("The endpoint responded but didn't return an image. Try again.");
    }

    return { imageUrl };
  } catch (err) {
    if (err instanceof TryOnError) throw err;
    throw new TryOnError(
      err instanceof Error ? `Try-on generation failed: ${err.message}` : "Try-on generation failed."
    );
  }
}
