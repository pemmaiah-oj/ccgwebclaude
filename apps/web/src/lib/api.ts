
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message ??
      data?.error ??
      `Request failed with status ${response.status}`,
    );
  }

  return data as T;
}

export interface MediaUploadResponse {
  success: boolean;
  message: string;
  image: {
    publicId: string;
    url: string;
    width: number;
    height: number;
    format: string;
    bytes: number;
  };
}

export async function uploadMediaImage(
  file: File,
): Promise<MediaUploadResponse> {
  const formData = new FormData();

  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/media/upload`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = Array.isArray(data?.message)
      ? data.message.join(', ')
      : data?.message ?? data?.error;

    throw new Error(
      message ?? `Image upload failed with status ${response.status}`,
    );
  }

  return data as MediaUploadResponse;
}
