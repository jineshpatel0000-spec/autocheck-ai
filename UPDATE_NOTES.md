# AutoCheck AI update

## Saved vehicles

Open the dashboard and choose **Delete** beside a vehicle. Confirming permanently removes that vehicle's saved details, photos and inspections. The application does not delete records automatically.

## Photos

Choose JPG, PNG or WEBP images on the new inspection form and save the vehicle. Photos upload individually. If an upload fails, retry the remaining photos without creating another vehicle.

On the dashboard, choose **Photos** beside a saved vehicle to view its photos or add more. Large images are resized before upload when needed. Up to 20 images can be selected at once, with a maximum original size of 25 MB each.

For Vercel, the backend stores photos in the database. Set the project's `DATABASE_URL` or `POSTGRES_URL` to your persistent PostgreSQL connection before deploying. Local installations can continue using the upload directory.

Login remains enabled. This update does not remove any existing records.
