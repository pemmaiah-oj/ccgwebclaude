
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import { UploadApiResponse } from 'cloudinary';
import { Readable } from 'stream';
import { cloudinary } from './cloudinary/cloudinary.provider';

@Injectable()
export class MediaService {
  async uploadImage(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Please select an image.');
    }

    const allowedMimeTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        'Only JPEG, PNG, WEBP and GIF images are allowed.',
      );
    }

    const maxFileSize = 5 * 1024 * 1024;

    if (file.size > maxFileSize) {
      throw new BadRequestException(
        'Image size must not exceed 5 MB.',
      );
    }

    try {
      const result = await new Promise<UploadApiResponse>(
        (resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder: 'cauvery-college/media',
              resource_type: 'image',
              overwrite: false,
            },
            (error, uploadedImage) => {
              if (error) {
                reject(error);
                return;
              }

              if (!uploadedImage) {
                reject(new Error('Cloudinary returned no image.'));
                return;
              }

              resolve(uploadedImage);
            },
          );

          Readable.from(file.buffer).pipe(uploadStream);
        },
      );

      return {
        success: true,
        message: 'Image uploaded successfully.',
        image: {
          publicId: result.public_id,
          url: result.secure_url,
          width: result.width,
          height: result.height,
          format: result.format,
          bytes: result.bytes,
        },
      };
    } catch (error) {
      console.error('========== CLOUDINARY UPLOAD ERROR ==========');
      console.error(error);
      console.error('=============================================');

      throw new InternalServerErrorException(
        'Image upload failed. Please check the API terminal.',
      );
    }
  }
}
