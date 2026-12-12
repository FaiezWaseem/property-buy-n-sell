CREATE TABLE `amenities` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `collection_properties` (
	`collection_id` text NOT NULL,
	`property_id` text NOT NULL,
	PRIMARY KEY(`collection_id`, `property_id`),
	FOREIGN KEY (`collection_id`) REFERENCES `collections`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `collections` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `contacts` (
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`phone` text DEFAULT '' NOT NULL,
	`whatsapp` text DEFAULT '' NOT NULL,
	`type` text DEFAULT '' NOT NULL,
	`agency` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `favourites` (
	`property_id` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `note_media` (
	`id` text PRIMARY KEY NOT NULL,
	`note_id` text NOT NULL,
	`file` text NOT NULL,
	FOREIGN KEY (`note_id`) REFERENCES `notes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text,
	`title` text DEFAULT '' NOT NULL,
	`body` text DEFAULT '' NOT NULL,
	`category` text DEFAULT 'General' NOT NULL,
	`pinned` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `price_history` (
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text NOT NULL,
	`price` real NOT NULL,
	`currency` text NOT NULL,
	`recorded_at` integer NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `properties` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`type` text DEFAULT 'house' NOT NULL,
	`purpose` text DEFAULT 'sale' NOT NULL,
	`status` text DEFAULT 'Newly Added' NOT NULL,
	`price` real,
	`currency` text DEFAULT 'USD' NOT NULL,
	`negotiable` integer DEFAULT false NOT NULL,
	`bedrooms` integer,
	`bathrooms` real,
	`floors` integer,
	`year_built` integer,
	`plot_area` real,
	`covered_area` real,
	`area_unit` text DEFAULT 'sqft' NOT NULL,
	`condition` text DEFAULT '' NOT NULL,
	`furnishing` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`personal_notes` text DEFAULT '' NOT NULL,
	`advantages` text DEFAULT '' NOT NULL,
	`disadvantages` text DEFAULT '' NOT NULL,
	`rating` integer DEFAULT 0 NOT NULL,
	`renovation_cost` real,
	`other_costs` real,
	`is_draft` integer DEFAULT false NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `property_amenities` (
	`property_id` text NOT NULL,
	`amenity_id` text NOT NULL,
	PRIMARY KEY(`property_id`, `amenity_id`),
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`amenity_id`) REFERENCES `amenities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `property_locations` (
	`property_id` text PRIMARY KEY NOT NULL,
	`country` text DEFAULT '' NOT NULL,
	`state` text DEFAULT '' NOT NULL,
	`city` text DEFAULT '' NOT NULL,
	`area` text DEFAULT '' NOT NULL,
	`society` text DEFAULT '' NOT NULL,
	`block` text DEFAULT '' NOT NULL,
	`street` text DEFAULT '' NOT NULL,
	`house_no` text DEFAULT '' NOT NULL,
	`landmark` text DEFAULT '' NOT NULL,
	`postal_code` text DEFAULT '' NOT NULL,
	`lat` real,
	`lng` real,
	`is_exact` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `property_media` (
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text NOT NULL,
	`kind` text NOT NULL,
	`file` text NOT NULL,
	`is_cover` integer DEFAULT false NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `property_sources` (
	`property_id` text PRIMARY KEY NOT NULL,
	`platform` text DEFAULT '' NOT NULL,
	`url` text DEFAULT '' NOT NULL,
	`discovered_at` integer,
	`notes` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `visit_checklists` (
	`visit_id` text NOT NULL,
	`item` text NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	PRIMARY KEY(`visit_id`, `item`),
	FOREIGN KEY (`visit_id`) REFERENCES `visits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `visit_media` (
	`id` text PRIMARY KEY NOT NULL,
	`visit_id` text NOT NULL,
	`file` text NOT NULL,
	FOREIGN KEY (`visit_id`) REFERENCES `visits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `visits` (
	`id` text PRIMARY KEY NOT NULL,
	`property_id` text NOT NULL,
	`scheduled_at` integer NOT NULL,
	`status` text DEFAULT 'Planned' NOT NULL,
	`contact_name` text DEFAULT '' NOT NULL,
	`contact_phone` text DEFAULT '' NOT NULL,
	`observations` text DEFAULT '' NOT NULL,
	`reminder_minutes` integer,
	`notification_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`property_id`) REFERENCES `properties`(`id`) ON UPDATE no action ON DELETE cascade
);
