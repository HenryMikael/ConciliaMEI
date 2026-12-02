import {
    createCategory,
    listCategories,
    updateCategory,
    deleteCategory,
} from "../services/category.service.js";

import {
    createCategorySchema,
    updateCategorySchema,
} from "../validators/category.validator.js";

export async function create(req, res, next) {
    try {
        const validation = createCategorySchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Invalid category data.",
                errors: validation.error.issues,
            });
        }

        const category = await createCategory(
            req.user.id,
            validation.data
        );

        return res.status(201).json({
            status: "success",
            data: category,
        });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                status: "error",
                message: "A category with this name and type already exists.",
            });
        }
        next(error);
    }
}

export async function list(req, res, next) {
    try {
        const categories = await listCategories(req.user.id);

        return res.status(200).json({
            status: "success",
            data: categories,
        });
    } catch (error) {
        next(error);
    }
}

export async function update(req, res, next) {
    try {
        const validation = updateCategorySchema.safeParse(req.body);

        if (!validation.success) {
            return res.status(400).json({
                status: "error",
                message: "Invalid category data.",
                errors: validation.error.issues,
            });
        }

        const category = await updateCategory(
            req.user.id,
            req.params.id,
            validation.data
        );

        if (!category) {
            return res.status(404).json({
                status: "error",
                message: "Category not found.",
            });
        }

        return res.status(200).json({
            status: "success",
            data: category,
        });
    } catch (error) {
        if (error.code === "23505") {
            return res.status(409).json({
                status: "error",
                message: "A category with this name and type already exists.",
            });
        }
        next(error);
    }
}

export async function remove(req, res, next) {
    try {
        const deleted = await deleteCategory(
            req.user.id,
            req.params.id
        );

        if (!deleted) {
            return res.status(404).json({
                status: "error",
                message: "Category not found.",
            });
        }

        return res.status(200).json({
            status: "success",
            message: "Category deleted successfully.",
        });
    } catch (error) {
        if (error.code === "23503") {
            return res.status(409).json({
                status: "error",
                message: "Cannot delete a category that has linked transactions.",
            });
        }
        next(error);
    }
}
