import db from '../../database/connection.js';
import { AppError } from '../middlewares/error.middleware.js';
import { formatReviewAccessibilityDetails, parseReviewAccessibilityDetails } from '../utils/reviewAccessibility.js';

const VALID_ACCESSIBILITY_LEVELS = ['POOR', 'GOOD', 'EXCELLENT'];

/**
 * Criar avaliação de um local (Exclusivo para TRAVELER)
 */
export async function createReview(req, res, next) {
  try {
    const { placeId } = req.params;
    const { experience_rating, accessibility_level, comment_text, accessibility_details, criteria_ratings } = req.body;

    if (!experience_rating || !accessibility_level) {
      throw new AppError('Nota da experiência (1 a 5) e nível de acessibilidade são obrigatórios.', 400);
    }

    const ratingNum = parseInt(experience_rating, 10);
    if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      throw new AppError('A nota da experiência deve ser um número inteiro entre 1 e 5.', 400);
    }

    const levelUpper = accessibility_level.toUpperCase();
    if (!VALID_ACCESSIBILITY_LEVELS.includes(levelUpper)) {
      throw new AppError(
        `Nível de acessibilidade inválido. Opções permitidas: ${VALID_ACCESSIBILITY_LEVELS.join(', ')}`,
        400
      );
    }
    const details = parseReviewAccessibilityDetails(accessibility_details);

    // Verificar se o local existe
    const place = await db('places').where({ id: placeId }).first();
    if (!place) {
      throw new AppError('Local não encontrado para avaliação.', 404);
    }

    const existingReview = await db('reviews').where({ place_id: placeId, traveler_id: req.user.id }).first();
    if (existingReview) throw new AppError('Você já publicou uma avaliação para este local.', 409);

    const needsAccessibilityAttention = details
      && Object.values(details).some((answer) => answer === 'no' || answer === 'partially');
    const reviewId = await db.transaction(async (trx) => {
      const [createdReviewId] = await trx('reviews').insert({
        place_id: placeId,
        traveler_id: req.user.id,
        experience_rating: ratingNum,
        accessibility_level: levelUpper,
        accessibility_details: details ? JSON.stringify(details) : null,
        comment_text: comment_text?.trim() || null,
        criteria_ratings: criteria_ratings && typeof criteria_ratings === 'object' ? JSON.stringify(criteria_ratings) : null,
        owner_reply_text: null
      });

      if (needsAccessibilityAttention) {
        await trx('notifications').insert({
          user_id: place.business_owner_id,
          related_review_id: createdReviewId,
          type: 'ACCESSIBILITY_FEEDBACK',
          title: 'Novo feedback de acessibilidade',
          message: `Uma avaliação identificou pontos de acessibilidade que precisam de atenção em ${place.establishment_name}. Confira os detalhes no painel.`
        });
      }

      return createdReviewId;
    });

    const createdReview = await db('reviews')
      .join('users', 'reviews.traveler_id', 'users.id')
      .select(
        'reviews.*',
        'users.full_name as traveler_name',
        'users.profile_picture as traveler_avatar'
      )
      .where('reviews.id', reviewId)
      .first();

    return res.status(201).json({
      message: 'Avaliação enviada com sucesso!',
      review: {
        ...createdReview,
        accessibility_details: formatReviewAccessibilityDetails(createdReview.accessibility_details)
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Listar avaliações de um local
 */
export async function listReviews(req, res, next) {
  try {
    const { placeId } = req.params;

    const reviews = await db('reviews')
      .join('users', 'reviews.traveler_id', 'users.id')
      .select(
        'reviews.*',
        'users.full_name as traveler_name',
        'users.profile_picture as traveler_avatar'
      )
      .where('reviews.place_id', placeId)
      .orderBy('reviews.created_at', 'desc');

    return res.status(200).json({
      total: reviews.length,
      reviews: reviews.map((review) => ({
        ...review,
        accessibility_details: formatReviewAccessibilityDetails(review.accessibility_details)
      }))
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Atualizar avaliação feita pelo viajante
 */
export async function updateReview(req, res, next) {
  try {
    const { id } = req.params;
    const { experience_rating, accessibility_level, comment_text, accessibility_details } = req.body;

    const review = await db('reviews').where({ id }).first();
    if (!review) {
      throw new AppError('Avaliação não encontrada.', 404);
    }

    if (review.traveler_id !== req.user.id) {
      throw new AppError('Você só pode editar suas próprias avaliações.', 403);
    }

    const updateData = {};
    if (experience_rating !== undefined) {
      const ratingNum = parseInt(experience_rating, 10);
      if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
        throw new AppError('Nota da experiência deve estar entre 1 e 5.', 400);
      }
      updateData.experience_rating = ratingNum;
    }

    if (accessibility_level !== undefined) {
      const levelUpper = accessibility_level.toUpperCase();
      if (!VALID_ACCESSIBILITY_LEVELS.includes(levelUpper)) {
        throw new AppError(`Nível de acessibilidade inválido: ${VALID_ACCESSIBILITY_LEVELS.join(', ')}`, 400);
      }
      updateData.accessibility_level = levelUpper;
    }

    if (comment_text !== undefined) {
      updateData.comment_text = comment_text.trim() || null;
    }

    if (accessibility_details !== undefined) {
      const details = parseReviewAccessibilityDetails(accessibility_details);
      updateData.accessibility_details = details ? JSON.stringify(details) : null;
    }

    await db('reviews').where({ id }).update(updateData);

    const updated = await db('reviews').where({ id }).first();

    return res.status(200).json({
      message: 'Avaliação atualizada com sucesso!',
      review: {
        ...updated,
        accessibility_details: formatReviewAccessibilityDetails(updated.accessibility_details)
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Excluir avaliação pelo viajante
 */
export async function deleteReview(req, res, next) {
  try {
    const { id } = req.params;

    const review = await db('reviews').where({ id }).first();
    if (!review) {
      throw new AppError('Avaliação não encontrada.', 404);
    }

    if (review.traveler_id !== req.user.id) {
      throw new AppError('Você só pode remover suas próprias avaliações.', 403);
    }

    await db('reviews').where({ id }).del();

    return res.status(200).json({
      message: 'Avaliação removida com sucesso!'
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Responder à avaliação (Exclusivo para o proprietário BUSINESS do local avaliado)
 */
export async function replyToReview(req, res, next) {
  try {
    const { id } = req.params;
    const { owner_reply_text, owner_improvement_text } = req.body;
    const replyText = typeof owner_reply_text === 'string' ? owner_reply_text.trim() : '';

    if (!replyText) {
      throw new AppError('O texto de resposta é obrigatório.', 400);
    }
    if (replyText.length > 3000) {
      throw new AppError('A resposta deve ter até 3000 caracteres.', 400);
    }

    if (owner_improvement_text !== undefined && typeof owner_improvement_text !== 'string') {
      throw new AppError('A descrição da melhoria deve ser um texto válido.', 400);
    }
    const improvementText = typeof owner_improvement_text === 'string' ? owner_improvement_text.trim() : '';
    if (improvementText.length > 1500) {
      throw new AppError('A descrição da melhoria deve ter até 1500 caracteres.', 400);
    }

    const review = await db('reviews')
      .join('places', 'reviews.place_id', 'places.id')
      .select(
        'reviews.id',
        'reviews.traveler_id',
        'reviews.owner_improvement_text',
        'places.business_owner_id',
        'places.establishment_name'
      )
      .where('reviews.id', id)
      .first();

    if (!review) {
      throw new AppError('Avaliação não encontrada.', 404);
    }

    if (review.business_owner_id !== req.user.id) {
      throw new AppError('Apenas o proprietário deste estabelecimento pode responder a esta avaliação.', 403);
    }

    const improvementChanged = improvementText.length > 0
      && improvementText !== (review.owner_improvement_text || '');
    await db.transaction(async (trx) => {
      const update = { owner_reply_text: replyText };
      if (improvementChanged) update.owner_improvement_text = improvementText;
      await trx('reviews').where({ id }).update(update);

      if (improvementChanged) {
        await trx('notifications').insert({
          user_id: review.traveler_id,
          related_review_id: review.id,
          type: 'ACCESSIBILITY_IMPROVEMENT',
          title: 'Melhoria de acessibilidade realizada',
          message: `${review.establishment_name} informou uma melhoria de acessibilidade: ${improvementText}`
        });
      }
    });

    const updatedReview = await db('reviews').where({ id }).first();

    return res.status(200).json({
      message: 'Resposta registrada com sucesso!',
      review: updatedReview
    });
  } catch (error) {
    next(error);
  }
}
